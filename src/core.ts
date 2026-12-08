import { resolveOptions, randomBetween, pick, clamp, type ResolvedOptions } from './options.js';
import type {
  BurstOnOptions,
  CursorStyleOptions,
  ScrollbarStyleOptions,
  Sparkle,
  SparkleController,
  SparkleOptions,
} from './types.js';

/** Heart centered at (0,0). */
function drawHeartShape(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.35, -s * 0.15, -s * 0.55, -s * 1.15, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.35, -s * 0.15, 0, s * 0.85);
  ctx.fill();
}

/** Six-point snowflake with little arms. */
function drawSnowShape(ctx: CanvasRenderingContext2D, s: number) {
  ctx.lineWidth = Math.max(0.7, s * 0.22);
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * s * 1.4, Math.sin(angle) * s * 1.4);
    const bx = Math.cos(angle) * s * 0.85;
    const by = Math.sin(angle) * s * 0.85;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.7) * s * 0.5, by + Math.sin(angle + 0.7) * s * 0.5);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.7) * s * 0.5, by + Math.sin(angle - 0.7) * s * 0.5);
    ctx.stroke();
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  let raf = 0;
  let last = 0;
  let pointer = { x: 0, y: 0, has: false };
  let spawnAccumulator = 0;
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

  function cursorConfig(): Required<CursorStyleOptions> | null {
    if (!opts.cursor) return null;
    const cfg = opts.cursor === true ? {} : opts.cursor;
    return {
      shape: cfg.shape ?? 'star',
      size: cfg.size ?? 7,
      color: cfg.color ?? opts.colors[0] ?? '#95ff77',
      glow: cfg.glow ?? true,
    };
  }

  function syncCursor() {
    const cfg = cursorConfig();
    if (!cfg) {
      doc.documentElement.classList.remove('sparklejs-cursor');
      cursorStyle?.remove();
      cursorStyle = null;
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

  function syncScrollbar() {
    if (!opts.scrollbar) {
      scrollbarStyle?.remove();
      scrollbarStyle = null;
      return;
    }
    const cfg: ScrollbarStyleOptions = opts.scrollbar === true ? {} : opts.scrollbar;
    const thumb = cfg.thumb ?? opts.colors[0] ?? '#95ff77';
    const hover = cfg.thumbHover ?? opts.colors[1] ?? thumb;
    const track = cfg.track ?? 'transparent';
    const width = Math.max(4, cfg.width ?? 10);
    if (!scrollbarStyle) {
      scrollbarStyle = doc.createElement('style');
      scrollbarStyle.dataset.sparklejs = 'scrollbar';
      doc.head.appendChild(scrollbarStyle);
    }
    scrollbarStyle.textContent = `
      html { scrollbar-color: ${thumb} ${track}; scrollbar-width: thin; }
      html::-webkit-scrollbar { width: ${width}px; height: ${width}px; }
      html::-webkit-scrollbar-track { background: ${track}; }
      html::-webkit-scrollbar-thumb { background: ${thumb}; border-radius: 999px; border: 2px solid ${track === 'transparent' ? 'transparent' : track}; }
      html::-webkit-scrollbar-thumb:hover { background: ${hover}; }
      html::-webkit-scrollbar-corner { background: transparent; }
    `;
  }

  let cursorSpin = 0;

  function drawCursor(px: number, py: number) {
    const cfg = cursorConfig();
    if (!cfg || !ctx) return;
    const s = cfg.size;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = cfg.color;
    ctx.strokeStyle = cfg.color;
    if (cfg.glow) {
      ctx.shadowColor = cfg.color;
      ctx.shadowBlur = s * 2.4;
    }

    if (cfg.shape === 'heart') {
      drawHeartShape(ctx, s * 0.92);
    } else if (cfg.shape === 'snow') {
      ctx.rotate(cursorSpin * 0.6);
      drawSnowShape(ctx, s);
    } else if (cfg.shape === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.shape === 'cross') {
      ctx.lineWidth = Math.max(1, s * 0.3);
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
    } else {
      ctx.rotate(cursorSpin);
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.6);
      ctx.quadraticCurveTo(s * 0.24, -s * 0.24, s * 1.6, 0);
      ctx.quadraticCurveTo(s * 0.24, s * 0.24, 0, s * 1.6);
      ctx.quadraticCurveTo(-s * 0.24, s * 0.24, -s * 1.6, 0);
      ctx.quadraticCurveTo(-s * 0.24, -s * 0.24, 0, -s * 1.6);
      ctx.fill();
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

  function spawn(x: number, y: number, scale = 1, boost = 1) {
    const life = randomBetween(opts.lifetime) * boost;
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(opts.speed) * scale;
    const particle: Sparkle = {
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
    };
    particles.push(particle);
    if (particles.length > 400) particles.shift();
    onSpawn?.(particle);
    ensureLoop();
  }

  function burst(x?: number, y?: number, count = opts.burstCount) {
    const px = x ?? pointer.x;
    const py = y ?? pointer.y;
    // the burst has to be visible: bigger, faster, longer-lived particles
    for (let i = 0; i < count; i += 1) spawn(px, py, 1.5, 1.8);
  }

  function onPointerMove(event: { clientX: number; clientY: number }) {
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
    if (opts.burstOnClick && !handledClicks.has(event as unknown as Event)) burst(pointer.x, pointer.y, opts.burstCount);
  }

  function drawShape(particle: Sparkle, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.strokeStyle = particle.color;
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    const s = particle.size;

    if (particle.shape === 'heart') {
      drawHeartShape(ctx, s * 0.9);
    } else if (particle.shape === 'snow') {
      drawSnowShape(ctx, s);
    } else if (particle.shape === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.shape === 'cross') {
      ctx.lineWidth = Math.max(0.6, s * 0.22);
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
    } else {
      // 4-point star: thin diamond with long points (the 90s "sparkle")
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.5);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.22, s * 1.5, 0);
      ctx.quadraticCurveTo(s * 0.22, s * 0.22, 0, s * 1.5);
      ctx.quadraticCurveTo(-s * 0.22, s * 0.22, -s * 1.5, 0);
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.22, 0, -s * 1.5);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now: number) {
    if (!running) return;
    const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0;
    last = now;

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
      drawShape(particle, clamp(particle.life / particle.maxLife, 0, 1));
      survivors.push(particle);
    }
    particles = survivors;

    if (pointer.has) drawCursor(pointer.x, pointer.y);

    if (particles.length === 0 && !opts.cursor) {
      stop();
      return;
    }
    raf = window.requestAnimationFrame(frame);
    if (!ctx) stop();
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
    const count = options.count ?? opts.burstCount;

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

      burst(x, y, count);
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
    } else if (running && (particles.length > 0 || opts.cursor)) {
      raf = window.requestAnimationFrame(frame);
    }
  }

  function destroy() {
    stop();
    particles = [];
    canvas.remove();
    doc.documentElement.classList.remove('sparklejs-cursor');
    cursorStyle?.remove();
    cursorStyle = null;
    scrollbarStyle?.remove();
    scrollbarStyle = null;
  }

  function update(next: Partial<SparkleOptions>) {
    opts = resolveOptions({ ...opts, ...next });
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
