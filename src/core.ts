import { resolveOptions, randomBetween, pick, clamp, type ResolvedOptions } from './options.js';
import type { Sparkle, SparkleController, SparkleOptions } from './types.js';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Cria o rastro de faíscas seguindo o ponteiro.
 *
 * ```ts
 * import { createSparkleCursor } from 'sparklejs';
 *
 * const sparkles = createSparkleCursor({ density: 1.2, colors: ['#95ff77'] });
 * // depois: sparkles.destroy()
 * ```
 */
export function createSparkleCursor(options: SparkleOptions = {}): SparkleController {
  if (typeof document === 'undefined') {
    // SSR: devolve um controller inerte pra não quebrar o import no servidor.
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

  // ambientes sem canvas (jsdom, navegador exótico) não podem quebrar a lib:
  // as partículas continuam existindo, só não são desenhadas.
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

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(x: number, y: number, scale = 1) {
    const life = randomBetween(opts.lifetime);
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(opts.speed) * scale;
    const particle: Sparkle = {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - speed * 0.35,
      life,
      maxLife: life,
      size: randomBetween(opts.size) * scale,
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
    for (let i = 0; i < count; i += 1) spawn(px, py, 1.35);
  }

  function onPointerMove(event: PointerEvent) {
    pointer = { x: event.clientX, y: event.clientY, has: true };
    if (reduced) return;
    spawnAccumulator += opts.density;
    while (spawnAccumulator >= 1) {
      spawn(pointer.x, pointer.y, 1);
      spawnAccumulator -= 1;
    }
  }

  function onPointerDown(event: PointerEvent) {
    pointer = { x: event.clientX, y: event.clientY, has: true };
    if (opts.burstOnClick) burst(pointer.x, pointer.y, opts.burstCount);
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

    if (particle.shape === 'dot') {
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
      // estrela de 4 pontas: losango fino com pontas longas (o "sparkle" dos anos 90)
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

    if (particles.length === 0) {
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
    // já estamos escutando, mas o loop pode ter parado por falta de partículas
    if (!raf) {
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    if (!canvas.isConnected) (doc.body ?? doc.documentElement).appendChild(canvas);
    sizeCanvas();
    target.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    target.addEventListener('pointerdown', onPointerDown as EventListener, { passive: true });
    window.addEventListener('resize', sizeCanvas);
    doc.addEventListener('visibilitychange', onVisibility);
    if (particles.length > 0) raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    target.removeEventListener('pointermove', onPointerMove as EventListener);
    target.removeEventListener('pointerdown', onPointerDown as EventListener);
    window.removeEventListener('resize', sizeCanvas);
    doc.removeEventListener('visibilitychange', onVisibility);
  }

  function onVisibility() {
    if (doc.hidden) {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else if (running && particles.length > 0) {
      raf = window.requestAnimationFrame(frame);
    }
  }

  function destroy() {
    stop();
    particles = [];
    canvas.remove();
  }

  function update(next: Partial<SparkleOptions>) {
    opts = resolveOptions({ ...opts, ...next });
    if (next.onSpawn !== undefined) onSpawn = next.onSpawn;
    canvas.style.zIndex = String(opts.zIndex);
    reduced = opts.respectReducedMotion && prefersReducedMotion();
  }

  start();

  return {
    start,
    stop,
    destroy,
    update,
    burst,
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
    get particleCount() {
      return 0;
    },
    get options() {
      return { ...opts };
    },
  };
}
