export { createSparkleCursor, prefersReducedMotion } from './core.js';
export { createSparkleAmbient } from './ambient.js';
export { createHitCounter } from './counter.js';
export { createSpotifyPlaylist, embedUrl, parseSpotifyUrl } from './playlist.js';
export { createRetro, retroStyle, hexToRgba } from './retro.js';
export { createSign } from './sign.js';
export { createBadge, createUnderConstruction } from './badges.js';
export { createWordArt, wordArtSvg, WORDART_FONTS } from './wordart.js';
export { drawSparkleShape } from './shapes.js';
export { DEFAULTS, DEFAULT_COLORS, DEFAULT_SHAPES, resolveOptions, clamp } from './options.js';
export type { AmbientMode, AmbientOptions, SparkleAmbient } from './ambient.js';
export type { CounterStorage, HitCounter, HitCounterOptions } from './counter.js';
export type { PlaylistPosition, SpotifyPlaylist, SpotifyPlaylistOptions } from './playlist.js';
export type {
  RetroOptions,
  RetroController,
  RetroBorderOptions,
  RetroGlowOptions,
  RetroHoverOptions,
  RetroAnimationOptions,
  BorderStyleName,
  GlowPreset,
  AnimationName,
} from './retro.js';
export type { Sign, SignOptions, SignMode } from './sign.js';
export type { Badge, BadgeKind, BadgeOptions, BadgeColors } from './badges.js';
export type { WordArt, WordArtOptions, WordArtEffect, WordArtFill, WordArtAnimation } from './wordart.js';
export type {
  Sparkle,
  SparkleOptions,
  SparkleShape,
  SparkleController,
  BurstOptions,
  BurstOnOptions,
  CursorStyleOptions,
  CursorGlowOptions,
  CursorGlowMode,
  CursorTrailOptions,
  CursorTrailMode,
  ScrollbarStyleOptions,
} from './types.js';
