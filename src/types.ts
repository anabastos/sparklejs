export type SparkleShape = 'star' | 'dot' | 'cross' | 'heart' | 'snow';

export interface CursorStyleOptions {
  /** Cursor shape (default: `'star'`). Also accepts `'heart'`, `'snow'`, `'dot'`, `'cross'`. */
  shape?: SparkleShape;
  /** Cursor size in px (default: 7). */
  size?: number;
  /** Main color (default: first color of the palette). */
  color?: string;
  /** Halo around the shape (default: true). */
  glow?: boolean;
}

export interface ScrollbarStyleOptions {
  /** Thumb color. Default: first color of the palette. */
  thumb?: string;
  /** Thumb color on hover. Default: second color of the palette. */
  thumbHover?: string;
  /** Track color. Default: transparent. */
  track?: string;
  /** Width in px (default: 10). */
  width?: number;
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
  /** If the user asked for less motion, only click bursts (default: true). */
  respectReducedMotion?: boolean;
  /**
   * Swaps the system cursor for a shape drawn on the canvas.
   * `true` uses the defaults; an object tunes size/color/glow.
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

export interface BurstOnOptions {
  /** How many sparkles per click (default: `burstCount`). */
  count?: number;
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
  burst(x?: number, y?: number, count?: number): void;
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
