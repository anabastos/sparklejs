export { createSparkleCursor, prefersReducedMotion } from './core.js';
export { createSparkleAmbient } from './ambient.js';
export { createHitCounter } from './counter.js';
export { createSpotifyPlaylist, embedUrl, parseSpotifyUrl } from './playlist.js';
export { DEFAULTS, DEFAULT_COLORS, DEFAULT_SHAPES, resolveOptions, clamp } from './options.js';
export type { AmbientOptions, SparkleAmbient } from './ambient.js';
export type { CounterStorage, HitCounter, HitCounterOptions } from './counter.js';
export type { PlaylistPosition, SpotifyPlaylist, SpotifyPlaylistOptions } from './playlist.js';
export type {
  Sparkle,
  SparkleOptions,
  SparkleShape,
  SparkleController,
  CursorStyleOptions,
  ScrollbarStyleOptions,
} from './types.js';
