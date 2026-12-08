/**
 * Ambient sparkles: the "moving objects" of the old web.
 *
 * One background canvas, particles that wander and respawn. Modes cover the
 * classics (rising stars, falling hearts/snow) plus drifting bubbles and a
 * slow swirl.
 */

import { randomBetween, pick } from './options.js';
import { drawSparkleShape } from './shapes.js';
import type { SparkleShape } from './types.js';

/** How the particles move. */
export type AmbientMode = 'rise' | 'fall' | 'drift' | 'swirl';

export interface AmbientOptions {
  colors?: string[];
  shapes?: SparkleShape[];
  /** How many sparkles at the same time (default: 28). */
  count?: number;
  /** Movement direction (default: `'rise'`). */
  mode?: AmbientMode;
  /** Speed in px/s (default: [8, 26]). */
  speed?: [number, number];
  /** Size in px (default: [2, 5]). */
  size?: [number, number];
  /** Max opacity (default: 0.55). */
  opacity?: number;
  /** Sideways sway in px (default: 14). */
  wobble?: number;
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
  rotation: number;
  spin: number;
  color: string;
  shape: SparkleShape;
};

const DEFAULTS: Required<AmbientOptions> = {
  colors: ['#95ff77', '#ff5c8a', '#7aa2ff', '#ffd75c', '#ffffff'],
  shapes: ['star', 'dot', 'cross'],
  count: 28,
  mode: 'rise',
  speed: [8, 26],
  size: [2, 5],
  opacity: 0.55,
  wobble: 14,
  zIndex: 0,
  respectReducedMotion: true,
};

function pair(value: [number, number] | undefined, fallback: [number, number]): [number, number] {
  return value ? [Math.min(value[0], value[1]), Math.max(value[0], value[1])] : fallback;
}

function resolve(options: AmbientOptions): Required<AmbientOptions> {
  return {
    colors: options.colors?.length ? options.colors : DEFAULTS.colors,
    shapes: options.shapes?.length ? options.shapes : DEFAULTS.shapes,
    count: Math.max(0, Math.round(options.count ?? DEFAULTS.count)),
    mode: options.mode ?? DEFAULTS.mode,
    speed: pair(options.speed, DEFAULTS.speed),
    size: pair(options.size, DEFAULTS.size),
    opacity: Math.min(1, Math.max(0, options.opacity ?? DEFAULTS.opacity)),
    wobble: Math.max(0, options.wobble ?? DEFAULTS.wobble),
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
 * const ambient = createSparkleAmbient({ count: 40, mode: 'fall', speed: [10, 30] });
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

  function make(initial = false): Floater {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const speed = randomBetween(opts.speed);
    const base: Floater = {
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0,
      vx: 0,
      size: randomBetween(opts.size),
      alpha: initial ? opts.opacity : 0,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 1.4,
      color: pick(opts.colors),
      shape: pick(opts.shapes),
    };

    if (opts.mode === 'fall') {
      base.y = -randomBetween([10, 120]);
      base.vy = speed;
      base.vx = (Math.random() - 0.5) * 12;
    } else if (opts.mode === 'drift') {
      const fromLeft = Math.random() < 0.5;
      base.x = fromLeft ? -randomBetween([10, 80]) : width + randomBetween([10, 80]);
      base.vx = (fromLeft ? 1 : -1) * speed;
      base.vy = (Math.random() - 0.5) * 14;
    } else if (opts.mode === 'swirl') {
      base.vy = -speed * 0.35;
      base.vx = Math.cos(base.phase) * speed * 0.8;
    } else {
      base.y = height + randomBetween([10, 90]);
      base.vy = -speed;
      base.vx = (Math.random() - 0.5) * 12;
    }

    // the first fill spreads everything across the screen, so the effect is
    // visible immediately instead of waiting for particles to travel in
    if (initial) {
      base.x = Math.random() * width;
      base.y = Math.random() * height;
    }
    return base;
  }

  function fill() {
    items = [];
    for (let i = 0; i < opts.count; i += 1) items.push(make(true));
  }

  function offscreen(item: Floater): boolean {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const margin = 70;
    if (opts.mode === 'fall') return item.y > height + margin;
    if (opts.mode === 'drift') return item.x < -margin || item.x > width + margin;
    if (opts.mode === 'swirl') {
      return item.y < -margin || item.y > height + margin || item.x < -margin || item.x > width + margin;
    }
    return item.y < -margin;
  }

  function draw(item: Floater) {
    if (!ctx) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, item.alpha));
    ctx.fillStyle = item.color;
    ctx.strokeStyle = item.color;
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);
    drawSparkleShape(ctx, item.shape, item.size);
    ctx.restore();
  }

  function frame(now: number) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;

    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const item of items) {
      item.phase += dt * 0.9;
      item.rotation += item.spin * dt;
      item.y += item.vy * dt;
      item.x += item.vx * dt;

      // sideways sway (golden-ratio-ish phase per particle keeps them apart)
      if (opts.mode === 'rise' || opts.mode === 'fall') {
        item.x += Math.sin(item.phase * 1.7) * opts.wobble * dt;
      } else if (opts.mode === 'swirl') {
        item.x += Math.cos(item.phase * 2.2) * opts.wobble * dt;
      }

      if (offscreen(item)) {
        Object.assign(item, make());
      }
      item.alpha = Math.min(opts.opacity, item.alpha + dt * (opts.opacity * 1.6 + 0.25));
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
      canvas.style.zIndex = String(opts.zIndex);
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
