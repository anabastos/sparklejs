/**
 * 90s styling for any element: dotted borders, neon glow, blinking text and
 * glowing hover states — the decorative half of the old web, without the
 * `<font>` tags.
 *
 * One stylesheet is injected per document (shared, ref-counted) and every
 * element gets its config through CSS custom properties. `destroy()` removes
 * classes, variables and the stylesheet, so nothing leaks.
 */

export type BorderStyleName =
  | 'solid'
  | 'dotted'
  | 'dashed'
  | 'double'
  | 'groove'
  | 'ridge'
  | 'inset'
  | 'outset'
  | 'none';

export type GlowPreset = 'off' | 'soft' | 'neon' | 'hard' | 'rainbow';

export type AnimationName =
  | 'none'
  | 'blink'
  | 'pulse'
  | 'flicker'
  | 'rainbow'
  | 'shake'
  | 'bounce'
  | 'float'
  | 'spin';

export interface RetroBorderOptions {
  /** CSS border-style. Default: `'dotted'`. */
  style?: BorderStyleName;
  /** Width in px. Default: `2`. */
  width?: number;
  /** Main color. Default: `'#ff5c8a'`. */
  color?: string;
  /** Second color for the glow/3D shadow. Default: derived from `color`. */
  color2?: string;
  /** Corner radius in px. Default: `0`. */
  radius?: number;
}

export interface RetroGlowOptions {
  /** `'soft'` (default), `'neon'`, `'hard'` (offset shadow) or `'rainbow'`. */
  preset?: GlowPreset;
  /** Glow color. Default: `'#ff5c8a'`. */
  color?: string;
  /** Blur radius in px. Default: `10` (soft) / `14` (neon). */
  blur?: number;
  /** Glow the text instead of the box. Default: `false`. */
  text?: boolean;
}

export interface RetroHoverOptions {
  /** Glow that lights up on hover. `true` uses the element glow color. */
  glow?: boolean | RetroGlowOptions;
  /** Border color on hover. */
  border?: string;
  /** Lift by N px on hover (`true` = 3px). */
  lift?: number | boolean;
  /** Scale on hover (`true` = 1.05). */
  scale?: number | boolean;
  /** Rainbow hue cycle while hovered. */
  rainbow?: boolean;
  /** Little 90s jiggle while hovered. */
  jiggle?: boolean;
}

export interface RetroAnimationOptions {
  /** Which animation. Default: `'blink'`. */
  name?: AnimationName;
  /** Duration in ms. Default: `1060` (the classic blink). */
  duration?: number;
  /** Delay in ms. Default: `0`. */
  delay?: number;
}

export interface RetroOptions {
  /** `true`, a border preset (`'dotted'`) or the full object. */
  border?: boolean | BorderStyleName | RetroBorderOptions;
  /** `true`, a preset name (`'neon'`) or the full object. */
  glow?: boolean | GlowPreset | RetroGlowOptions;
  animation?: boolean | AnimationName | RetroAnimationOptions;
  hover?: boolean | RetroHoverOptions;
}

export interface RetroController {
  /** Styles one element. Returns the "undo" for that element. */
  apply(el: Element | null, extra?: RetroOptions): () => void;
  /** Styles every element matching a selector. Returns the "undo". */
  applyAll(selector: string, extra?: RetroOptions): () => void;
  /** Changes the controller defaults and re-applies to every tracked element. */
  update(next: RetroOptions): void;
  /** Removes classes, variables and the injected stylesheet. */
  destroy(): void;
  /** Where the generated CSS lives (null in SSR). */
  readonly styleSheet: HTMLStyleElement | null;
}

const BORDER_DEFAULT: Required<RetroBorderOptions> = {
  style: 'dotted',
  width: 2,
  color: '#ff5c8a',
  color2: '#ffb3d1',
  radius: 0,
};

const GLOW_DEFAULT: Required<RetroGlowOptions> = {
  preset: 'soft',
  color: '#ff5c8a',
  blur: 10,
  text: false,
};

const ANIMATION_DEFAULT: Required<RetroAnimationOptions> = {
  name: 'blink',
  duration: 1060,
  delay: 0,
};

const STYLE_MARK = 'retro';

/** How many live controllers need the stylesheet (it is shared). */
let refCount = 0;

function hasDom(): boolean {
  return typeof document !== 'undefined' && !!document.head;
}

function stylesheetCss(): string {
  return `
/* sparklejs · retro styling */
.sjs-retro { transition: box-shadow .18s ease, border-color .18s ease, transform .18s ease, filter .18s ease; }

/* borders */
.sjs-border { border: var(--sjs-bw, 2px) var(--sjs-bs, dotted) var(--sjs-bc, #ff5c8a); border-radius: var(--sjs-br, 0); }
.sjs-border-rainbow { border-image: linear-gradient(90deg, #ff5c8a, #ffe96b, #95ff77, #5ce1ff, #b07cff) 1; }

/* glow — box and text variants */
.sjs-glow-soft { box-shadow: 0 0 var(--sjs-gblur, 10px) var(--sjs-gc, #ff5c8a); }
.sjs-glow-neon {
  box-shadow:
    0 0 calc(var(--sjs-gblur, 14px) * .45) var(--sjs-gc, #ff5c8a),
    0 0 var(--sjs-gblur, 14px) var(--sjs-gc, #ff5c8a),
    0 0 calc(var(--sjs-gblur, 14px) * 2.4) var(--sjs-gc2, rgba(255, 92, 138, .55));
}
.sjs-glow-hard { box-shadow: var(--sjs-gx, 4px) var(--sjs-gy, 4px) 0 var(--sjs-gc, #ff5c8a); }
.sjs-glow-rainbow { animation: sjs-hue 7s linear infinite; }

.sjs-glow-text { text-shadow: 0 0 var(--sjs-gblur, 8px) var(--sjs-gc, #ff5c8a); }
.sjs-glow-text.sjs-glow-neon {
  text-shadow:
    0 0 calc(var(--sjs-gblur, 12px) * .4) #fff,
    0 0 var(--sjs-gblur, 12px) var(--sjs-gc, #ff5c8a),
    0 0 calc(var(--sjs-gblur, 12px) * 2) var(--sjs-gc2, rgba(255, 92, 138, .6));
  box-shadow: none;
}
.sjs-glow-text.sjs-glow-hard { text-shadow: var(--sjs-gx, 3px) var(--sjs-gy, 3px) 0 var(--sjs-gc, #ff5c8a); box-shadow: none; }
.sjs-glow-text.sjs-glow-soft { box-shadow: none; }

/* hover states */
.sjs-hover-glow:hover {
  box-shadow:
    0 0 calc(var(--sjs-hblur, 14px) * .5) var(--sjs-hgc, #ff5c8a),
    0 0 var(--sjs-hblur, 14px) var(--sjs-hgc, #ff5c8a),
    0 0 calc(var(--sjs-hblur, 14px) * 2) var(--sjs-hgc2, rgba(255, 92, 138, .5));
  filter: brightness(1.12);
}
.sjs-hover-text:hover { text-shadow: 0 0 var(--sjs-hblur, 10px) var(--sjs-hgc, #ff5c8a); }
.sjs-hover-border:hover { border-color: var(--sjs-hbc, #ffe96b) !important; }
.sjs-hover-lift:hover { transform: translateY(calc(var(--sjs-hlift, 3px) * -1)); }
.sjs-hover-scale:hover { transform: scale(var(--sjs-hscale, 1.05)); }
.sjs-hover-rainbow:hover { animation: sjs-hue 1.4s linear infinite; }
.sjs-hover-jiggle:hover { animation: sjs-jiggle .35s ease-in-out infinite; }

/* animations */
.sjs-anim-blink { animation: sjs-blink var(--sjs-adur, 1060ms) steps(2, start) var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-pulse { animation: sjs-pulse var(--sjs-adur, 1.6s) ease-in-out var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-flicker { animation: sjs-flicker var(--sjs-adur, 2.4s) linear var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-rainbow { animation: sjs-hue var(--sjs-adur, 6s) linear var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-shake { animation: sjs-shake var(--sjs-adur, .5s) ease-in-out var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-bounce { animation: sjs-bounce var(--sjs-adur, 1.1s) ease-in-out var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-float { animation: sjs-float var(--sjs-adur, 3.6s) ease-in-out var(--sjs-adelay, 0ms) infinite; }
.sjs-anim-spin { animation: sjs-spin var(--sjs-adur, 3.2s) linear var(--sjs-adelay, 0ms) infinite; }

@keyframes sjs-blink { 50% { opacity: .15; } }
@keyframes sjs-hue { to { filter: hue-rotate(360deg); } }
@keyframes sjs-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.045); } }
@keyframes sjs-flicker {
  0%, 18%, 22%, 25%, 53%, 57%, 100% { opacity: 1; }
  20%, 24%, 55% { opacity: .35; }
}
@keyframes sjs-shake {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  25% { transform: translate(-1px, 1px) rotate(-1deg); }
  75% { transform: translate(1px, -1px) rotate(1deg); }
}
@keyframes sjs-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes sjs-float { 0%, 100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-5px) rotate(1deg); } }
@keyframes sjs-spin { to { transform: rotate(360deg); } }
@keyframes sjs-jiggle { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }

/* the cursor only disappears where there is a real pointer */
@media (hover: hover) and (pointer: fine) {
  .sjs-cursor-none, .sjs-cursor-none * { cursor: none !important; }
}

/* someone asked for less motion: keep the colors, drop the movement */
@media (prefers-reduced-motion: reduce) {
  .sjs-anim-blink,
  .sjs-anim-pulse,
  .sjs-anim-flicker,
  .sjs-anim-rainbow,
  .sjs-anim-shake,
  .sjs-anim-bounce,
  .sjs-anim-float,
  .sjs-anim-spin,
  .sjs-hover-rainbow:hover,
  .sjs-hover-jiggle:hover,
  .sjs-glow-rainbow { animation: none !important; }
  .sjs-retro { transition: none; }
}
`.trim();
}

function ensureStylesheet(): HTMLStyleElement | null {
  if (!hasDom()) return null;
  const existing = document.querySelector<HTMLStyleElement>(`style[data-sparklejs="${STYLE_MARK}"]`);
  if (existing) {
    refCount += 1;
    return existing;
  }
  const el = document.createElement('style');
  el.dataset.sparklejs = STYLE_MARK;
  el.textContent = stylesheetCss();
  document.head.appendChild(el);
  refCount += 1;
  return el;
}

function releaseStylesheet(el: HTMLStyleElement | null): void {
  if (!el) return;
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0) el.remove();
}

function normalizeBorder(value: RetroOptions['border']): Required<RetroBorderOptions> | null {
  if (!value) return null;
  if (value === true) return { ...BORDER_DEFAULT };
  if (typeof value === 'string') return { ...BORDER_DEFAULT, style: value };
  return { ...BORDER_DEFAULT, ...value };
}

function normalizeGlow(value: RetroOptions['glow']): Required<RetroGlowOptions> | null {
  if (!value) return null;
  let raw: RetroGlowOptions;
  if (value === true) raw = {};
  else if (typeof value === 'string') raw = { preset: value };
  else raw = value;
  const preset = raw.preset ?? GLOW_DEFAULT.preset;
  if (preset === 'off') return null;
  const blur = raw.blur ?? (preset === 'neon' ? 14 : preset === 'hard' ? 0 : GLOW_DEFAULT.blur);
  return { ...GLOW_DEFAULT, ...raw, preset, blur };
}

function normalizeAnimation(value: RetroOptions['animation']): Required<RetroAnimationOptions> | null {
  if (!value || value === 'none') return null;
  if (value === true) return { ...ANIMATION_DEFAULT };
  if (typeof value === 'string') return { ...ANIMATION_DEFAULT, name: value };
  return { ...ANIMATION_DEFAULT, ...value, name: value.name ?? ANIMATION_DEFAULT.name };
}

type HoverConfig = {
  glow: Required<RetroGlowOptions> | null;
  border: string | null;
  lift: number;
  scale: number;
  rainbow: boolean;
  jiggle: boolean;
};

function normalizeHover(value: RetroOptions['hover'], fallbackColor: string): HoverConfig | null {
  if (!value) return null;
  const raw: RetroHoverOptions = value === true ? { glow: true } : value;
  const glow = raw.glow
    ? { ...GLOW_DEFAULT, color: fallbackColor, blur: 14, ...(raw.glow === true ? {} : raw.glow) }
    : null;
  return {
    glow,
    border: raw.border ?? null,
    lift: raw.lift === true ? 3 : typeof raw.lift === 'number' ? raw.lift : 0,
    scale: raw.scale === true ? 1.05 : typeof raw.scale === 'number' ? raw.scale : 0,
    rainbow: raw.rainbow ?? false,
    jiggle: raw.jiggle ?? false,
  };
}

type Tracked = {
  el: Element;
  base: RetroOptions;
  extra: RetroOptions;
  variables: Map<string, { value: string; priority: string }>;
  classes: Set<string>;
};

/**
 * Creates the styler.
 *
 * ```ts
 * const retro = createRetro({ border: { style: 'dotted', width: 6 } });
 * retro.apply(document.querySelector('.card'), { glow: 'neon', animation: 'blink' });
 * ```
 */
export function createRetro(options: RetroOptions = {}): RetroController {
  const styleSheet = ensureStylesheet();
  const tracked: Tracked[] = [];
  let defaults: RetroOptions = { ...options };
  let destroyed = false;

  function setVar(entry: Tracked, name: string, value: string): void {
    const el = entry.el as HTMLElement;
    if (!el.style) return;
    if (!entry.variables.has(name)) {
      entry.variables.set(name, {
        value: el.style.getPropertyValue(name),
        priority: el.style.getPropertyPriority(name),
      });
    }
    el.style.setProperty(name, value);
  }

  function addClass(entry: Tracked, name: string): void {
    if (!name) return;
    entry.el.classList.add(name);
    entry.classes.add(name);
  }

  function paint(entry: Tracked): void {
    const opts: RetroOptions = { ...defaults, ...entry.base, ...entry.extra };
    // limpa o que foi aplicado antes de repintar
    entry.classes.forEach((c) => entry.el.classList.remove(c));
    entry.classes.clear();

    const border = normalizeBorder(opts.border);
    if (border) {
      addClass(entry, 'sjs-retro');
      addClass(entry, 'sjs-border');
      setVar(entry, '--sjs-bw', `${border.width}px`);
      setVar(entry, '--sjs-bs', border.style);
      setVar(entry, '--sjs-bc', border.color);
      setVar(entry, '--sjs-br', `${border.radius}px`);
      if (border.style === 'double' || border.style === 'groove' || border.style === 'ridge') {
        setVar(entry, '--sjs-bc', border.color);
      }
      if (border.color2 && border.style === 'double') setVar(entry, '--sjs-bc2', border.color2);
    }

    const glow = normalizeGlow(opts.glow);
    if (glow) {
      addClass(entry, 'sjs-retro');
      addClass(entry, `sjs-glow-${glow.preset}`);
      if (glow.text) addClass(entry, 'sjs-glow-text');
      setVar(entry, '--sjs-gblur', `${glow.blur}px`);
      setVar(entry, '--sjs-gc', glow.color);
      setVar(entry, '--sjs-gc2', hexToRgba(glow.color, 0.55));
      setVar(entry, '--sjs-gx', `${Math.max(2, Math.round(glow.blur * 0.3))}px`);
      setVar(entry, '--sjs-gy', `${Math.max(2, Math.round(glow.blur * 0.3))}px`);
    }

    const anim = normalizeAnimation(opts.animation);
    if (anim) {
      addClass(entry, 'sjs-retro');
      addClass(entry, `sjs-anim-${anim.name}`);
      setVar(entry, '--sjs-adur', `${anim.duration}ms`);
      setVar(entry, '--sjs-adelay', `${anim.delay}ms`);
    }

    const glowColor = glow?.color ?? border?.color ?? '#ff5c8a';
    const hover = normalizeHover(opts.hover, glowColor);
    if (hover) {
      addClass(entry, 'sjs-retro');
      if (hover.glow) {
        addClass(entry, 'sjs-hover-glow');
        if (hover.glow.text) addClass(entry, 'sjs-hover-text');
        setVar(entry, '--sjs-hblur', `${hover.glow.blur}px`);
        setVar(entry, '--sjs-hgc', hover.glow.color);
        setVar(entry, '--sjs-hgc2', hexToRgba(hover.glow.color, 0.5));
      }
      if (hover.border) {
        addClass(entry, 'sjs-hover-border');
        setVar(entry, '--sjs-hbc', hover.border);
      }
      if (hover.lift) {
        addClass(entry, 'sjs-hover-lift');
        setVar(entry, '--sjs-hlift', `${hover.lift}px`);
      }
      if (hover.scale) {
        addClass(entry, 'sjs-hover-scale');
        setVar(entry, '--sjs-hscale', String(hover.scale));
      }
      if (hover.rainbow) addClass(entry, 'sjs-hover-rainbow');
      if (hover.jiggle) addClass(entry, 'sjs-hover-jiggle');
    }
  }

  function restore(entry: Tracked): void {
    entry.classes.forEach((c) => entry.el.classList.remove(c));
    entry.classes.clear();
    const el = entry.el as HTMLElement;
    entry.variables.forEach((prev, name) => {
      if (!el.style) return;
      if (prev.value) el.style.setProperty(name, prev.value, prev.priority);
      else el.style.removeProperty(name);
    });
    entry.variables.clear();
  }

  function apply(el: Element | null, extra: RetroOptions = {}): () => void {
    if (!el || destroyed) return () => {};
    const entry: Tracked = { el, base: {}, extra, variables: new Map(), classes: new Set() };
    tracked.push(entry);
    paint(entry);
    return () => {
      restore(entry);
      const index = tracked.indexOf(entry);
      if (index >= 0) tracked.splice(index, 1);
    };
  }

  return {
    apply,
    applyAll(selector, extra = {}) {
      if (!hasDom() || destroyed) return () => {};
      const found = Array.from(document.querySelectorAll(selector));
      const undos = found.map((el) => apply(el, extra));
      return () => undos.forEach((undo) => undo());
    },
    update(next) {
      defaults = { ...defaults, ...next };
      tracked.forEach(paint);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      tracked.forEach(restore);
      tracked.length = 0;
      releaseStylesheet(styleSheet);
    },
    get styleSheet() {
      return styleSheet;
    },
  };
}

/** One-shot helper: styles one element using a shared styler. */
export function retroStyle(el: Element | null, options: RetroOptions = {}): () => void {
  const controller = createRetro(options);
  const undo = controller.apply(el, {});
  return () => {
    undo();
    controller.destroy();
  };
}

/** `#ff5c8a` → `rgba(255, 92, 138, alpha)`; other formats pass through. */
export function hexToRgba(color: string, alpha: number): string {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return color;
  let hex = match[1] as string;
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const int = Number.parseInt(hex, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
