/**
 * Sparkles flutuando sozinhas (os "objetos se movendo" do roadmap de 2005).
 * A background canvas: particles that rise slowly and respawn at the bottom.
 */

import { randomBetween, pick } from './options.js';
import type { SparkleShape } from './types.js';

export interface AmbientOptions {
  colors?: string[];
  shapes?: SparkleShape[];
  /** How many sparkles at the same time (default: 28). */
  count?: number;
  /** Velocidade de subida em px/s (default: [8, 26]). */
  speed?: [number, number];
  /** Tamanho em px (default: [2, 5]). */
  size?: [number, number];
  /** Max opacity (default: 0.55). */
  opacity?: number;
  /** z-index do canvas (default: 0). */
  zIndex?: number;
  /** With `prefers-reduced-motion` it does not animate (default: true). */
  respectReducedMotion?: boolean;
}

export interface SparkleAmbient {
  start(): void;
  stop(): void;
  destroy(): void;
  readonly canvas: HTMLCanvasElement | null;
  readonly particleCount: number;
  update(next: Partial<AmbientOptions>): void;
}

type Floater = {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
  shape: SparkleShape;
};

const DEFAULTS: Required<AmbientOptions> = {
  colors: ['#95ff77', '#ff5c8a', '#7aa2ff', '#ffd75c', '#ffffff'],
  shapes: ['star', 'dot', 'cross'],
  count: 28,
  speed: [8, 26],
  size: [2, 5],
  opacity: 0.55,
  zIndex: 0,
  respectReducedMotion: true,
};

function resolve(options: AmbientOptions): Required<AmbientOptions> {
  return {
    colors: options.colors?.length ? options.colors : DEFAULTS.colors,
    shapes: options.shapes?.length ? options.shapes : DEFAULTS.shapes,
    count: Math.max(0, Math.round(options.count ?? DEFAULTS.count)),
    speed: options.speed ?? DEFAULTS.speed,
    size: options.size ?? DEFAULTS.size,
    opacity: Math.min(1, Math.max(0, options.opacity ?? DEFAULTS.opacity)),
    zIndex: options.zIndex ?? DEFAULTS.zIndex,
    respectReducedMotion: options.respectReducedMotion ?? DEFAULTS.respectReducedMotion,
  };
}

/** true quando o sistema pediu menos movimento. */
function reduced(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Creates the background sparkles.
 *
 * ```ts
 * const ambient = createSparkleAmbient({ count: 40, speed: [10, 30] });
 * // later: ambient.destroy()
 * ```
 */
export function createSparkleAmbient(options: AmbientOptions = {}): SparkleAmbient {
  if (typeof document === 'undefined') return inertAmbient();

  let opts = resolve(options);
  const doc = document;
  const canvas = doc.createElement('canvas');
  canvas.dataset.sparklejs = 'ambient';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: String(opts.zIndex),
  } satisfies Partial<CSSStyleDeclaration>);

  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }

  let items: Floater[] = [];
  let raf = 0;
  let last = 0;
  let running = false;

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(y?: number): Floater {
    return {
      x: Math.random() * window.innerWidth,
      y: y ?? window.innerHeight + Math.random() * 80,
      vy: -randomBetween(opts.speed),
      vx: (Math.random() - 0.5) * 10,
      size: randomBetween(opts.size),
      alpha: 0,
      phase: Math.random() * Math.PI * 2,
      color: pick(opts.colors),
      shape: pick(opts.shapes),
    };
  }

  function fill() {
    items = [];
    for (let i = 0; i < opts.count; i += 1) {
      const item = make(Math.random() * window.innerHeight);
      item.alpha = opts.opacity;
      items.push(item);
    }
  }

  function draw(item: Floater) {
    if (!ctx) return;
    const s = item.size;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, item.alpha));
    ctx.fillStyle = item.color;
    ctx.strokeStyle = item.color;
    ctx.translate(item.x, item.y);
    ctx.rotate(item.phase);

    if (item.shape === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.shape === 'cross') {
      ctx.lineWidth = Math.max(0.6, s * 0.22);
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
    } else {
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
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;

    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const item of items) {
      item.phase += dt * 0.6;
      item.y += item.vy * dt;
      item.x += item.vx * dt;
      item.vy += 6 * dt; // desacelera a subida
      const topZone = window.innerHeight * 0.25;
      if (item.y < topZone) item.alpha = Math.max(0, item.alpha - dt * 0.9);
      else item.alpha = Math.min(opts.opacity, item.alpha + dt * 0.8);

      if (item.y < -40 || item.alpha <= 0.01) {
        Object.assign(item, make());
      }
      draw(item);
    }

    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    if (opts.respectReducedMotion && reduced()) return;
    running = true;
    last = 0;
    if (!canvas.isConnected) (doc.body ?? doc.documentElement).appendChild(canvas);
    sizeCanvas();
    fill();
    window.addEventListener('resize', sizeCanvas);
    raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener('resize', sizeCanvas);
  }

  function destroy() {
    stop();
    items = [];
    canvas.remove();
  }

  start();

  return {
    start,
    stop,
    destroy,
    update(next) {
      opts = resolve({ ...opts, ...next });
      fill();
    },
    get canvas() {
      return canvas;
    },
    get particleCount() {
      return items.length;
    },
  };
}

function inertAmbient(): SparkleAmbient {
  return {
    start() {},
    stop() {},
    destroy() {},
    update() {},
    canvas: null,
    get particleCount() {
      return 0;
    },
  };
}
