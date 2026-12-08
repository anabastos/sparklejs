export type SparkleShape =
  | 'star'
  | 'dot'
  | 'cross'
  | 'heart'
  | 'snow'
  | 'plus'
  | 'flower'
  | 'bubble'
  | 'butterfly';

/** How the halo around the custom cursor behaves. */
export type CursorGlowMode =
  | 'off'
  | 'soft'
  | 'neon'
  | 'pulse'
  | 'rainbow'
  | 'aurora'
  | 'orbit'
  | 'halo';

export interface CursorGlowOptions {
  /** Behaviour of the halo (default: `'soft'`). */
  mode?: CursorGlowMode;
  /** Halo color (default: the cursor color). */
  color?: string;
  /** Blur radius in px (default: `size * 2.4`). */
  blur?: number;
  /** Extra colors used by `'aurora'` and `'orbit'` (default: the palette). */
  colors?: string[];
  /** Seconds per cycle for `'pulse'` / `'rainbow'` (default: 1.6). */
  speed?: number;
}

/** Where the little dots go after leaving the cursor. */
export type CursorTrailMode = 'off' | 'fall' | 'rise' | 'orbit' | 'fade';

export interface CursorTrailOptions {
  /** `'fall'` (the anabastos.me/Tinkerbell dots), `'rise'`, `'orbit'`, `'fade'` or `'off'`. */
  mode?: CursorTrailMode;
  /** Dots per second, moving or resting (default: 18). */
  rate?: number;
  /** Dot size in px, `[min, max]` (default: `[1, 3]`). */
  size?: [number, number];
  /** Single dot color (default: the cursor color). */
  color?: string;
  /** Palette for the dots (default: `[color]`). */
  colors?: string[];
  /** Initial speed in px/s, `[min, max]` (default: `[20, 70]`). */
  speed?: [number, number];
  /** Lifetime in ms, `[min, max]` (default: `[600, 1400]`). */
  lifetime?: [number, number];
}

export interface CursorStyleOptions {
  /** Cursor shape (default: `'star'`). */
  shape?: SparkleShape;
  /** Cursor size in px (default: 7). */
  size?: number;
  /** Main color (default: first color of the palette). */
  color?: string;
  /**
   * Halo around the shape (default: true). `true` = `'soft'`, `false` = off,
   * or an object with `{ mode, color, blur, colors, speed }`.
   */
  glow?: boolean | CursorGlowOptions;
  /**
   * Dots that keep leaving the cursor (default: off).
   * `true` = `'fall'`, a mode name, or `{ mode, rate, size, speed, lifetime }`.
   */
  trail?: boolean | CursorTrailMode | CursorTrailOptions;
  /** Slowly spins the shape (default: true; star/plus ignore it). */
  spin?: boolean;
}

export interface ScrollbarStyleOptions {
  /** Thumb color. Default: first color of the palette. */
  thumb?: string;
  /** Thumb color on hover. Default: second color of the palette. */
  thumbHover?: string;
  /** Second color for `'gradient'` / `'neon'`. Default: `thumbHover`. */
  thumb2?: string;
  /** Track color. Default: transparent. */
  track?: string;
  /** Width in px (default: 10). */
  width?: number;
  /** Thumb corner radius in px (default: 999 = pill). */
  radius?: number;
  /** `'solid'` (default), `'gradient'`, `'dotted'` or `'neon'`. */
  style?: 'solid' | 'gradient' | 'dotted' | 'neon';
  /** Track border color (default: none). */
  trackBorder?: string;
  /** Hides the arrow buttons (default: true). */
  buttons?: boolean;
  /** CSS selector that gets the scrollbar (default: `'html'`). */
  selector?: string;
}

export interface BurstOptions {
  /** How many sparkles (default: `burstCount`). */
  count?: number;
  /**
   * How far the burst reaches, in px, or `'page'` for the whole viewport
   * (default: `burstSpread`).
   */
  spread?: number | 'page';
  /** How long the burst lives, in ms (default: `burstDuration`). */
  duration?: number;
  /** Spread the particles in an even ring instead of random angles (default: true). */
  ring?: boolean;
  /** Draw the expanding shockwave ring (default: `burstShockwave`). */
  shockwave?: boolean;
}

export interface SparkleOptions {
  /** Element that listens to the pointer. Default: `document`. */
  target?: HTMLElement | Document | null;
  /** Colors used in random order. */
  colors?: string[];
  /** Shapes picked at random for each particle. */
  shapes?: SparkleShape[];
  /** Particles per movement event (fractions allowed: 0.4 = 4 in every 10 movements). */
  density?: number;
  /** Size in px, `[min, max]`. */
  size?: [number, number];
  /** Lifetime in ms, `[min, max]`. */
  lifetime?: [number, number];
  /** Initial speed in px/s, `[min, max]` — negative values fall. */
  speed?: [number, number];
  /** Gravity in px/s². */
  gravity?: number;
  /** Air drag (0 = none, 1 = stops immediately). */
  friction?: number;
  /** Canvas z-index. */
  zIndex?: number;
  /** Explodes a burst of sparkles on click/tap. */
  burstOnClick?: boolean;
  /** How many sparkles per click. */
  burstCount?: number;
  /** How far a click burst reaches: px, or `'page'` (default: 360). */
  burstSpread?: number | 'page';
  /** How long a click burst lives, in ms (default: 1100). */
  burstDuration?: number;
  /** Particles leave in an even ring instead of random angles (default: true). */
  burstRing?: boolean;
  /** Draws the expanding shockwave ring on click (default: true). */
  burstShockwave?: boolean;
  /** If the user asked for less motion, only click bursts (default: true). */
  respectReducedMotion?: boolean;
  /**
   * Swaps the system cursor for a shape drawn on the canvas.
   * `true` uses the defaults; an object tunes shape/size/color/glow/trail.
   */
  cursor?: boolean | CursorStyleOptions;
  /** Gives the page scrollbar the library's look. */
  scrollbar?: boolean | ScrollbarStyleOptions;
  /** Called when a particle is born (useful for debugging). */
  onSpawn?: (particle: Readonly<Sparkle>) => void;
}

export type Sparkle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  shape: SparkleShape;
};

export interface BurstOnOptions extends BurstOptions {
  /** Uses the element center when the event carries no coordinates (keyboard). */
  useCenter?: boolean;
}

export interface SparkleController {
  /** Starts listening and running the animation loop. */
  start(): void;
  /** Stops listening and drawing (keeps the canvas mounted). */
  stop(): void;
  /** Removes canvas, listeners and stops the loop. */
  destroy(): void;
  /** Swaps options in real time (merged with the current ones). */
  update(next: Partial<SparkleOptions>): void;
  /** Bursts sparkles at (x, y) — defaults to the last known pointer position. */
  burst(x?: number, y?: number, count?: number, options?: BurstOptions): void;
  /**
   * Makes any element (or selector) sparkle on click — independent from the
   * cursor. Returns the function that turns it off.
   */
  burstOn(
    target: string | Element | Element[] | NodeListOf<Element> | HTMLCollection,
    options?: BurstOnOptions,
  ): () => void;
  /** The mounted canvas (null in SSR). */
  readonly canvas: HTMLCanvasElement | null;
  /** How many particles are alive right now (useful in tests). */
  readonly particleCount: number;
  /** Options in use (a copy). */
  readonly options: Readonly<Required<Omit<SparkleOptions, 'target' | 'onSpawn'>>>;
}
