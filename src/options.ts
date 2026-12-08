import type { SparkleOptions, SparkleShape } from './types.js';

export type ResolvedOptions = Required<Omit<SparkleOptions, 'target' | 'onSpawn'>>;

export const DEFAULT_COLORS = ['#95ff77', '#ff5c8a', '#7aa2ff', '#ffd75c', '#ffffff'];
export const DEFAULT_SHAPES: SparkleShape[] = ['star', 'dot', 'cross'];

export const DEFAULTS: ResolvedOptions = {
  colors: DEFAULT_COLORS,
  shapes: DEFAULT_SHAPES,
  density: 1,
  size: [2, 5],
  lifetime: [500, 1100],
  speed: [12, 55],
  gravity: 90,
  friction: 0.86,
  zIndex: 2147483000,
  burstOnClick: true,
  burstCount: 14,
  burstSpread: 360,
  burstDuration: 1100,
  burstRing: true,
  burstShockwave: true,
  respectReducedMotion: true,
  cursor: false,
  scrollbar: false,
};

function pair(value: [number, number] | undefined, fallback: [number, number]): [number, number] {
  if (!value) return fallback;
  const [a, b] = value;
  return [Math.min(a, b), Math.max(a, b)];
}

function spread(value: number | 'page' | undefined, fallback: number | 'page'): number | 'page' {
  if (value === 'page') return 'page';
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, value);
}

/** Merges user options with the defaults, sanitizing what can be sanitized. */
export function resolveOptions(options: SparkleOptions = {}): ResolvedOptions {
  const colors = options.colors?.filter(Boolean);
  const shapes = options.shapes?.filter(Boolean);
  return {
    colors: colors?.length ? colors : DEFAULT_COLORS,
    shapes: shapes?.length ? shapes : DEFAULT_SHAPES,
    density: clamp(options.density ?? DEFAULTS.density, 0, 10),
    size: pair(options.size, DEFAULTS.size),
    lifetime: pair(options.lifetime, DEFAULTS.lifetime),
    speed: pair(options.speed, DEFAULTS.speed),
    gravity: options.gravity ?? DEFAULTS.gravity,
    friction: clamp(options.friction ?? DEFAULTS.friction, 0, 1),
    zIndex: options.zIndex ?? DEFAULTS.zIndex,
    burstOnClick: options.burstOnClick ?? DEFAULTS.burstOnClick,
    burstCount: Math.max(0, Math.round(options.burstCount ?? DEFAULTS.burstCount)),
    burstSpread: spread(options.burstSpread, DEFAULTS.burstSpread),
    burstDuration: Math.max(120, options.burstDuration ?? DEFAULTS.burstDuration),
    burstRing: options.burstRing ?? DEFAULTS.burstRing,
    burstShockwave: options.burstShockwave ?? DEFAULTS.burstShockwave,
    respectReducedMotion: options.respectReducedMotion ?? DEFAULTS.respectReducedMotion,
    cursor: options.cursor ?? DEFAULTS.cursor,
    scrollbar: options.scrollbar ?? DEFAULTS.scrollbar,
  };
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function randomBetween([min, max]: [number, number], rng: () => number = Math.random): number {
  return min + rng() * (max - min);
}

export function pick<T>(list: readonly T[], rng: () => number = Math.random): T {
  return list[Math.floor(rng() * list.length) % list.length] as T;
}
