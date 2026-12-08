import { resolveOptions, randomBetween, pick, clamp, type ResolvedOptions } from './options.js';
import { drawSparkleShape } from './shapes.js';
import type {
  BurstOnOptions,
  BurstOptions,
  CursorGlowMode,
  CursorStyleOptions,
  CursorTrailMode,
  ScrollbarStyleOptions,
  Sparkle,
  SparkleController,
  SparkleOptions,
  SparkleShape,
} from './types.js';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type CursorGlow = {
  mode: CursorGlowMode;
  color: string;
  blur: number;
  colors: string[];
  speed: number;
};

type CursorTrail = {
  mode: Exclude<CursorTrailMode, 'off'>;
  rate: number;
  size: [number, number];
  colors: string[];
  speed: [number, number];
  lifetime: [number, number];
};

type ResolvedCursor = {
  shape: SparkleShape;
  size: number;
  color: string;
  spin: boolean;
  glow: CursorGlow;
  trail: CursorTrail | null;
};

type TrailDot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
};

type Shockwave = {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
};

/** Hard ceiling so a crazy config never freezes a page. */
const MAX_PARTICLES = 900;
const MAX_DOTS = 240;

/**
 * Merges a nested option object (glow, trail) so `update()` can patch one
 * field without wiping the rest. Scalars (`true`/`false`) replace as usual.
 */
function mergeNested<T>(current: T | undefined, patch: T | undefined): T | undefined {
  if (patch === undefined) return current;
  if (!patch || typeof patch !== 'object' || !current || typeof current !== 'object') return patch;
  return { ...(current as object), ...(patch as object) } as T;
}

/**
 * Creates the sparkle trail that follows the pointer.
 *
 * ```ts
 * import { createSparkleCursor } from 'sparklejs';
 *
 * const sparkles = createSparkleCursor({ density: 1.2, colors: ['#95ff77'] });
 * // later: sparkles.destroy()
 * ```
 */
export function createSparkleCursor(options: SparkleOptions = {}): SparkleController {
  if (typeof document === 'undefined') {
    // SSR: return an inert controller so the import does not break on the server.
    return inertController(options);
  }

  const doc = document;
  const target: HTMLElement | Document = options.target ?? doc;
  let opts: ResolvedOptions = resolveOptions(options);
  let onSpawn = options.onSpawn;

  const canvas = doc.createElement('canvas');
  canvas.dataset.sparklejs = 'canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: String(opts.zIndex),
  } satisfies Partial<CSSStyleDeclaration>);

  // environments without canvas (jsdom, exotic browser) must not break the lib:
  // particles still exist, they are just not drawn.
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  let particles: Sparkle[] = [];
  let dots: TrailDot[] = [];
  let waves: Shockwave[] = [];
  let raf = 0;
  let last = 0;
  let clock = 0;
  let pointer = { x: 0, y: 0, has: false };
  let spawnAccumulator = 0;
  let trailAccumulator = 0;
  let running = false;
  let reduced = opts.respectReducedMotion && prefersReducedMotion();

  // pointer events everywhere they exist; mouse/touch for older browsers
  const hasPointerEvents = typeof window !== 'undefined' && 'PointerEvent' in window;
  const moveTypes = hasPointerEvents ? ['pointermove'] : ['mousemove', 'touchmove'];
  const downTypes = hasPointerEvents ? ['pointerdown'] : ['mousedown', 'touchstart'];
  const moveHandler = (event: Event) => onPointerMove(pointOf(event));
  const downHandler = (event: Event) => onPointerDown(pointOf(event));

  // ---- custom cursor and scrollbar: injected CSS, removed on destroy ----
  let cursorStyle: HTMLStyleElement | null = null;
  let scrollbarStyle: HTMLStyleElement | null = null;

  function resolvePair(
    value: [number, number] | undefined,
    fallback: [number, number],
  ): [number, number] {
    if (!value) return fallback;
    return [Math.min(value[0], value[1]), Math.max(value[0], value[1])];
  }

  function cursorConfig(): ResolvedCursor | null {
    if (!opts.cursor) return null;
    const cfg: CursorStyleOptions = opts.cursor === true ? {} : opts.cursor;
    const size = clamp(cfg.size ?? 7, 1, 200);
    const color = cfg.color ?? opts.colors[0] ?? '#95ff77';

    const rawGlow = cfg.glow ?? true;
    const glowCfg = rawGlow === true ? {} : rawGlow === false ? { mode: 'off' as const } : rawGlow;
    const glow: CursorGlow = {
      mode: glowCfg.mode ?? 'soft',
      color: glowCfg.color ?? color,
      blur: Math.max(0, glowCfg.blur ?? size * 2.4),
      colors: glowCfg.colors?.length ? glowCfg.colors : opts.colors,
      speed: Math.max(0.05, glowCfg.speed ?? 1.6),
    };
    if (glow.mode === 'off') glow.blur = 0;

    const rawTrail = cfg.trail;
    let trail: CursorTrail | null = null;
    if (rawTrail) {
      const t = rawTrail === true ? {} : typeof rawTrail === 'string' ? { mode: rawTrail } : rawTrail;
      const mode = t.mode ?? 'fall';
      if (mode !== 'off') {
        trail = {
          mode,
          rate: clamp(t.rate ?? 18, 0, 120),
          size: resolvePair(t.size, [1, 3]),
          colors: t.colors?.length ? t.colors : [t.color ?? color],
          speed: resolvePair(t.speed, [20, 70]),
          lifetime: resolvePair(t.lifetime, [600, 1400]),
        };
      }
    }

    return {
      shape: cfg.shape ?? 'star',
      size,
      color,
      spin: cfg.spin ?? true,
      glow,
      trail,
    };
  }

  function syncCursor() {
    const cfg = cursorConfig();
    if (!cfg) {
      doc.documentElement.classList.remove('sparklejs-cursor');
      cursorStyle?.remove();
      cursorStyle = null;
      dots = [];
      return;
    }
    if (!cursorStyle) {
      cursorStyle = doc.createElement('style');
      cursorStyle.dataset.sparklejs = 'cursor';
      cursorStyle.textContent =
        '@media (hover: hover) and (pointer: fine) { .sparklejs-cursor, .sparklejs-cursor * { cursor: none !important; } }';
      doc.head.appendChild(cursorStyle);
    }
    doc.documentElement.classList.add('sparklejs-cursor');
  }

  function scrollbarCss(): string {
    const cfg: ScrollbarStyleOptions = opts.scrollbar === true ? {} : (opts.scrollbar as ScrollbarStyleOptions);
    const width = Math.round(clamp(cfg.width ?? 10, 4, 40));
    const thumb = cfg.thumb ?? opts.colors[0] ?? '#95ff77';
    const hover = cfg.thumbHover ?? opts.colors[1] ?? thumb;
    const thumb2 = cfg.thumb2 ?? hover;
    const track = cfg.track ?? 'transparent';
    const radius = Math.max(0, Math.round(cfg.radius ?? 999));
    const style = cfg.style ?? 'solid';
    const gradient = style === 'gradient' || style === 'neon';
    const thumbPaint = gradient ? `linear-gradient(180deg, ${thumb}, ${thumb2})` : thumb;
    const edge = track === 'transparent' ? 'transparent' : track;
    const thumbBorder = style === 'dotted' ? `2px dotted ${edge}` : `2px solid ${edge}`;
    const trackBorder = cfg.trackBorder ? `border-left: 2px solid ${cfg.trackBorder};` : '';
    const glow = style === 'neon' ? `box-shadow: 0 0 ${Math.round(width * 1.5)}px ${thumb};` : '';
    const buttons = cfg.buttons === false ? 'none' : 'block';
    // a selector, not CSS: strip anything that could close the rule
    const sel = (cfg.selector ?? 'html').replace(/[{}\n;]/g, '') || 'html';

    return `
      ${sel} { scrollbar-color: ${thumb} ${track}; scrollbar-width: ${width >= 14 ? 'auto' : 'thin'}; }
      ${sel}::-webkit-scrollbar { width: ${width}px; height: ${width}px; }
      ${sel}::-webkit-scrollbar-track { background: ${track}; ${trackBorder} }
      ${sel}::-webkit-scrollbar-thumb { background: ${thumbPaint}; border-radius: ${radius}px; border: ${thumbBorder}; ${glow} }
      ${sel}::-webkit-scrollbar-thumb:hover { background: ${hover}; }
      ${sel}::-webkit-scrollbar-button { display: ${buttons}; }
      ${sel}::-webkit-scrollbar-corner { background: transparent; }
    `;
  }

  function syncScrollbar() {
    if (!opts.scrollbar) {
      scrollbarStyle?.remove();
      scrollbarStyle = null;
      return;
    }
    if (!scrollbarStyle) {
      scrollbarStyle = doc.createElement('style');
      scrollbarStyle.dataset.sparklejs = 'scrollbar';
      doc.head.appendChild(scrollbarStyle);
    }
    scrollbarStyle.textContent = scrollbarCss();
  }

  let cursorSpin = 0;

  function rainbow(offset = 0): string {
    return `hsl(${Math.round((clock * 90 + offset) % 360)} 92% 66%)`;
  }

  function withGlow(color: string, blur: number, draw: () => void) {
    if (!ctx) return;
    if (blur > 0) {
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
    }
    draw();
    ctx.shadowBlur = 0;
  }

  function drawTrailDot(dot: TrailDot, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, Math.max(0.35, dot.size * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCursor(px: number, py: number) {
    const cfg = cursorConfig();
    if (!cfg || !ctx) return;
    const s = cfg.size;
    const g = cfg.glow;

    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = cfg.color;
    ctx.strokeStyle = cfg.color;

    // halo ring: a soft orbit around the shape
    if (g.mode === 'halo') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1, s * 0.16);
      ctx.strokeStyle = g.color;
      withGlow(g.color, s * 1.8, () => {
        ctx?.beginPath();
        ctx?.arc(0, 0, s * 2.3, 0, Math.PI * 2);
        ctx?.stroke();
      });
      ctx.restore();
    }

    // orbiting dots
    if (g.mode === 'orbit') {
      const colors = g.colors.length ? g.colors : [g.color];
      for (let i = 0; i < 3; i += 1) {
        const angle = clock * 2.4 + (Math.PI * 2 * i) / 3;
        const radius = s * 2.2;
        const color = colors[i % colors.length] ?? g.color;
        ctx.save();
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.9;
        withGlow(color, s * 1.4, () => {
          ctx?.beginPath();
          ctx?.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.max(1, s * 0.24), 0, Math.PI * 2);
          ctx?.fill();
        });
        ctx.restore();
      }
    }

    // three colored ghosts drifting around the shape
    if (g.mode === 'aurora') {
      const colors = g.colors.length ? g.colors : [cfg.color, '#ff5c8a', '#5ce1ff'];
      for (let i = 0; i < 3; i += 1) {
        const angle = clock * 1.3 + (Math.PI * 2 * i) / 3;
        const color = colors[i % colors.length] ?? cfg.color;
        ctx.save();
        ctx.translate(Math.cos(angle) * s * 0.7, Math.sin(angle * 1.4) * s * 0.7);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        withGlow(color, s * 3, () => drawSparkleShape(ctx as CanvasRenderingContext2D, cfg.shape, s * 0.8));
        ctx.restore();
      }
    }

    // main shape
    const rainbowOn = g.mode === 'rainbow';
    const mainColor = rainbowOn ? rainbow() : cfg.color;
    let blur = g.blur;
    if (g.mode === 'pulse') {
      const wave = 0.5 + 0.5 * Math.sin(clock * Math.PI * 2 * g.speed);
      blur = g.blur * (0.35 + 1.25 * wave);
    }
    if (g.mode === 'neon') blur = g.blur * 1.7;
    if (g.mode === 'off') blur = 0;

    ctx.fillStyle = mainColor;
    ctx.strokeStyle = mainColor;
    if (cfg.spin && (cfg.shape === 'star' || cfg.shape === 'snow' || cfg.shape === 'flower')) {
      ctx.rotate(cursorSpin * 0.6);
    }
    if (blur > 0) {
      ctx.shadowColor = rainbowOn ? mainColor : g.color;
      ctx.shadowBlur = blur;
    }
    drawSparkleShape(ctx, cfg.shape, s);

    if (g.mode === 'neon') {
      // bright core over the blurred outline
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      drawSparkleShape(ctx, cfg.shape, s * 0.45);
    }

    ctx.restore();
    cursorSpin += 0.03;
  }

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function push(particle: Sparkle) {
    particles.push(particle);
    if (particles.length > MAX_PARTICLES) particles.splice(0, particles.length - MAX_PARTICLES);
    onSpawn?.(particle);
  }

  function spawn(x: number, y: number, scale = 1, boost = 1) {
    const life = randomBetween(opts.lifetime) * boost;
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(opts.speed) * scale;
    push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - speed * 0.35,
      life,
      maxLife: life,
      size: randomBetween(opts.size) * scale * boost,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 6,
      color: pick(opts.colors),
      shape: pick(opts.shapes),
    });
    ensureLoop();
  }

  function spawnTrailDot(cfg: ResolvedCursor) {
    const trail = cfg.trail;
    if (!trail) return;
    const size = randomBetween(trail.size);
    const life = randomBetween(trail.lifetime);
    const baseX = pointer.x + (Math.random() - 0.5) * cfg.size * 1.2;
    const baseY = pointer.y + (Math.random() - 0.5) * cfg.size * 0.8;
    const p = {
      x: baseX,
      y: baseY,
      vx: (Math.random() - 0.5) * 10,
      vy: 0,
      size,
      life,
      maxLife: life,
      color: pick(trail.colors),
    };

    if (trail.mode === 'fall') {
      p.vy = randomBetween(trail.speed);
    } else if (trail.mode === 'rise') {
      p.vy = -randomBetween(trail.speed);
    } else if (trail.mode === 'orbit') {
      const angle = clock * 3 + Math.random() * Math.PI * 2;
      const speed = randomBetween(trail.speed);
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
    } // 'fade' keeps the dot where it was born

    dots.push(p);
    if (dots.length > MAX_DOTS) dots.shift();
  }

  function burst(x?: number, y?: number, count = opts.burstCount, extra: BurstOptions = {}) {
    const px = x ?? pointer.x;
    const py = y ?? pointer.y;
    const spread = extra.spread ?? opts.burstSpread;
    const radius = spread === 'page' ? Math.hypot(window.innerWidth, window.innerHeight) * 0.62 : spread;
    const duration = Math.max(150, extra.duration ?? opts.burstDuration);
    const ring = extra.ring ?? opts.burstRing;

    for (let i = 0; i < count; i += 1) {
      const life = duration * (0.8 + Math.random() * 0.45);
      const angle = ring
        ? (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.3
        : Math.random() * Math.PI * 2;
      // each particle gets a speed that carries it a good part of the radius
      const reach = radius * (0.55 + Math.random() * 0.55);
      const speed = reach / (life / 1000);
      push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: randomBetween(opts.size) * (1.6 + Math.random() * 1.3),
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 7,
        color: pick(opts.colors),
        shape: pick(opts.shapes),
      });
    }

    if (extra.shockwave ?? opts.burstShockwave) {
      waves.push({
        x: px,
        y: py,
        radius: 0,
        maxRadius: radius,
        life: duration,
        maxLife: duration,
        color: pick(opts.colors),
      });
      if (waves.length > 12) waves.shift();
    }
    ensureLoop();
  }

  function onPointerMove(event: { clientX: number; clientY: number; pointerType?: string }) {
    pointer = { x: event.clientX, y: event.clientY, has: true };
    if (opts.cursor) ensureLoop();
    if (reduced) return;
    spawnAccumulator += opts.density;
    while (spawnAccumulator >= 1) {
      spawn(pointer.x, pointer.y, 1);
      spawnAccumulator -= 1;
    }
  }

  /** Normalizes mouse, pointer and touch events into a point. */
  function pointOf(event: Event): { clientX: number; clientY: number } {
    const touch = (event as TouchEvent).touches?.[0] ?? (event as TouchEvent).changedTouches?.[0];
    const source = touch ?? (event as MouseEvent);
    return { clientX: source?.clientX ?? 0, clientY: source?.clientY ?? 0 };
  }

  // clicks already handled by burstOn() do not fire the global burst again
  const handledClicks = new WeakSet<Event>();

  function onPointerDown(event: { clientX: number; clientY: number }) {
    pointer = { x: event.clientX, y: event.clientY, has: true };
    if (opts.burstOnClick && !handledClicks.has(event as unknown as Event)) {
      burst(pointer.x, pointer.y, opts.burstCount);
    }
  }

  function drawParticle(particle: Sparkle, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.strokeStyle = particle.color;
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    drawSparkleShape(ctx, particle.shape, particle.size);
    ctx.restore();
  }

  function frame(now: number) {
    if (!running) return;
    const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0;
    last = now;
    clock += dt;

    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const survivors: Sparkle[] = [];
    for (const particle of particles) {
      particle.life -= dt * 1000;
      if (particle.life <= 0) continue;
      particle.vy += opts.gravity * dt;
      const damping = Math.pow(opts.friction, dt * 60);
      particle.vx *= damping;
      particle.vy *= damping;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rotation += particle.spin * dt;
      drawParticle(particle, clamp(particle.life / particle.maxLife, 0, 1));
      survivors.push(particle);
    }
    particles = survivors;

    // shockwaves
    waves = waves.filter((wave) => {
      wave.life -= dt * 1000;
      if (wave.life <= 0) return false;
      const progress = 1 - wave.life / wave.maxLife;
      const eased = 1 - Math.pow(1 - progress, 2.4);
      wave.radius = wave.maxRadius * eased;
      if (!ctx) return false;
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.55;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = Math.max(1, 4 * (1 - progress));
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, Math.max(1, wave.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    const cfg = cursorConfig();

    // dots dripping from the cursor — also while the mouse is still
    if (cfg?.trail && pointer.has && !reduced) {
      trailAccumulator += dt * cfg.trail.rate;
      while (trailAccumulator >= 1) {
        spawnTrailDot(cfg);
        trailAccumulator -= 1;
      }
    }

    dots = dots.filter((dot) => {
      dot.life -= dt * 1000;
      if (dot.life <= 0) return false;
      if (dot.vy !== 0 || dot.vx !== 0) {
        dot.vy += (dot.vy >= 0 ? 120 : -60) * dt; // falls a bit faster than it rises
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;
      }
      drawTrailDot(dot, clamp(dot.life / dot.maxLife, 0, 1));
      return true;
    });

    if (pointer.has && cfg) drawCursor(pointer.x, pointer.y);

    if (particles.length === 0 && dots.length === 0 && waves.length === 0 && !opts.cursor) {
      // nothing left to draw: pause the loop but keep listening, so the next
      // click or mouse move still works
      raf = 0;
      return;
    }
    raf = window.requestAnimationFrame(frame);
  }

  function ensureLoop() {
    if (!running) {
      start();
      return;
    }
    // we are already listening, but the loop may have stopped for lack of particles
    if (!raf) {
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }
  }

  function resolveTargets(
    target: string | Element | Element[] | NodeListOf<Element> | HTMLCollection,
  ): Element[] {
    if (typeof target === 'string') return Array.from(doc.querySelectorAll(target));
    if (target instanceof Element) return [target];
    return Array.from(target as ArrayLike<Element>);
  }

  function burstOn(
    target: string | Element | Element[] | NodeListOf<Element> | HTMLCollection,
    options: BurstOnOptions = {},
  ): () => void {
    const elements = resolveTargets(target);
    // resolved at click time so `update({ burstCount })` keeps working
    const count = options.count;

    function handler(event: Event) {
      handledClicks.add(event);
      event.stopPropagation(); // keeps the document handler from bursting again
      const mouse = event as MouseEvent;
      let x = mouse.clientX;
      let y = mouse.clientY;

      if ((!x && !y) || options.useCenter) {
        const rect = (event.currentTarget as Element).getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }

      burst(x, y, count ?? opts.burstCount, options);
    }

    elements.forEach((el) => downTypes.forEach((type) => el.addEventListener(type, handler)));
    return () => elements.forEach((el) => downTypes.forEach((type) => el.removeEventListener(type, handler)));
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    if (!canvas.isConnected) (doc.body ?? doc.documentElement).appendChild(canvas);
    sizeCanvas();
    moveTypes.forEach((type) => target.addEventListener(type, moveHandler as EventListener, { passive: true }));
    downTypes.forEach((type) => target.addEventListener(type, downHandler as EventListener, { passive: true }));
    window.addEventListener('resize', sizeCanvas);
    doc.addEventListener('visibilitychange', onVisibility);
    syncCursor();
    syncScrollbar();
    if (particles.length > 0 || opts.cursor) raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    moveTypes.forEach((type) => target.removeEventListener(type, moveHandler as EventListener));
    downTypes.forEach((type) => target.removeEventListener(type, downHandler as EventListener));
    window.removeEventListener('resize', sizeCanvas);
    doc.removeEventListener('visibilitychange', onVisibility);
    doc.documentElement.classList.remove('sparklejs-cursor');
    cursorStyle?.remove();
    cursorStyle = null;
    scrollbarStyle?.remove();
    scrollbarStyle = null;
  }

  function onVisibility() {
    if (doc.hidden) {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else if (running && (particles.length > 0 || dots.length > 0 || waves.length > 0 || opts.cursor)) {
      raf = window.requestAnimationFrame(frame);
    }
  }

  function destroy() {
    stop();
    particles = [];
    dots = [];
    waves = [];
    canvas.remove();
    doc.documentElement.classList.remove('sparklejs-cursor');
    cursorStyle?.remove();
    cursorStyle = null;
    scrollbarStyle?.remove();
    scrollbarStyle = null;
  }

  function update(next: Partial<SparkleOptions>) {
    const merged: Partial<SparkleOptions> = { ...next };
    // `update({ cursor: { size } })` should not wipe shape/glow/trail
    if (next.cursor && typeof next.cursor === 'object' && opts.cursor && typeof opts.cursor === 'object') {
      const current = opts.cursor;
      const patch = next.cursor;
      merged.cursor = {
        ...current,
        ...patch,
        glow: mergeNested(current.glow, patch.glow),
        trail: mergeNested(current.trail, patch.trail),
      };
    }
    if (next.scrollbar && typeof next.scrollbar === 'object' && opts.scrollbar && typeof opts.scrollbar === 'object') {
      merged.scrollbar = { ...opts.scrollbar, ...next.scrollbar };
    }
    opts = resolveOptions({ ...opts, ...merged });
    if (next.onSpawn !== undefined) onSpawn = next.onSpawn;
    canvas.style.zIndex = String(opts.zIndex);
    reduced = opts.respectReducedMotion && prefersReducedMotion();
    syncCursor();
    syncScrollbar();
    if (opts.cursor) ensureLoop();
  }

  start();

  return {
    start,
    stop,
    destroy,
    update,
    burst,
    burstOn,
    get canvas() {
      return canvas;
    },
    get particleCount() {
      return particles.length;
    },
    get options() {
      return { ...opts };
    },
  };
}

function inertController(options: SparkleOptions): SparkleController {
  const opts = resolveOptions(options);
  return {
    start() {},
    stop() {},
    canvas: null,
    destroy() {},
    update() {},
    burst() {},
    burstOn() {
      return () => {};
    },
    get particleCount() {
      return 0;
    },
    get options() {
      return { ...opts };
    },
  };
}
