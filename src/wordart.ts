/**
 * WordArt-style headings, generated as SVG — the sparkling logo lettering of
 * 1999, but with real gradients, a real glow filter and no image editor.
 *
 * You type the word normally (`text: 'FOGO'`) and pick the decorations.
 * The SVG is pure markup: it can be inlined, downloaded, used as an `<img>`
 * source or dropped in a README.
 */

export type WordArtFill = 'candy' | 'rainbow' | 'chrome' | 'fire' | 'gold' | 'neon' | 'ice' | 'solid';
export type WordArtEffect =
  | 'none'
  | 'arc'
  | 'wave'
  | 'fire'
  | 'ice'
  | 'glitter'
  | 'neon'
  | 'pixel'
  | 'shadow'
  | 'outline'
  | 'emboss';
export type WordArtAnimation = 'none' | 'twinkle' | 'bob' | 'hue' | 'flicker';

export interface WordArtOptions {
  /** The word, written normally: `'sparkle'`, `'FOGO'`, `'anabastos'`. */
  text: string;
  /** Any CSS font family. Default: Comic Sans stack. */
  font?: string;
  /** Font size in px (also drives the viewBox). Default: `56`. */
  size?: number;
  /** Fill preset. Default: `'candy'`. */
  fill?: WordArtFill;
  /** Solid color when `fill: 'solid'`. */
  color?: string;
  /** Gradient stops (overrides the preset). */
  colors?: string[];
  /** Glow strength, 0 (off) to 40. Default: `10`. */
  glow?: number;
  /** Glow color. Default: the first gradient stop. */
  glowColor?: string;
  /** Outline stroke color. Default: `'rgba(255,255,255,.85)'`. */
  strokeColor?: string;
  /** Outline width in px. Default: `1.5`. */
  strokeWidth?: number;
  /** Decoration around the letters. Default: `'none'`. */
  effect?: WordArtEffect;
  /** Star sparkles around the text: 0 (off) to 24. Default: `6` when glow > 0. */
  sparkles?: number;
  /** Animate the SVG (CSS inside the SVG). Default: `'twinkle'`. */
  animation?: WordArtAnimation;
  /** Background rectangle; `'transparent'` (default) draws none. */
  background?: string;
  /** Letter spacing in px. Default: `1`. */
  letterSpacing?: number;
  /** Italic slant, in degrees. Default: `-8` for arc/wave, `0` otherwise. */
  rotate?: number;
  /** Accessible label (defaults to the text). */
  ariaLabel?: string;
}

export interface WordArt {
  /** The inline `<svg>` (null outside the browser). */
  readonly element: SVGElement | null;
  /** Current markup, ready to be copy-pasted. */
  readonly svg: string;
  /** `data:image/svg+xml` URI, ready for `<img src>` or CSS. */
  toDataUri(): string;
  /** Re-renders with merged options. */
  update(next: Partial<WordArtOptions>): void;
  /** Triggers a download of the `.svg` file. */
  download(filename?: string): void;
  destroy(): void;
}

export const WORDART_FONTS = [
  'Comic Sans MS, Comic Sans, Chalkboard SE, cursive',
  'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif',
  'Georgia, "Times New Roman", serif',
  '"Arial Black", Gadget, sans-serif',
  '"Courier New", Courier, monospace',
  '"Trebuchet MS", Tahoma, sans-serif',
  'Verdana, Geneva, sans-serif',
  '"Times New Roman", Times, serif',
  'system-ui, -apple-system, "Segoe UI", sans-serif',
];

const FILLS: Record<Exclude<WordArtFill, 'solid'>, string[]> = {
  candy: ['#ff5c8a', '#ff8fb0', '#ffe96b', '#b07cff'],
  rainbow: ['#ff3b3b', '#ff9a3c', '#ffe96b', '#95ff77', '#5ce1ff', '#7a6bff', '#ff5cd1'],
  chrome: ['#ffffff', '#dfe9ff', '#9fb6d8', '#ffffff', '#6f86a8'],
  fire: ['#fff3a8', '#ffb43c', '#ff5c3c', '#c2185b'],
  gold: ['#fff6c2', '#ffd75c', '#c98f1a', '#ffe96b'],
  neon: ['#e8ffe0', '#95ff77', '#26d07c', '#95ff77'],
  ice: ['#ffffff', '#dff3ff', '#8ad4ff', '#4aa8e0'],
};

const DEFAULT_FONT = WORDART_FONTS[0] as string;

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stops(colors: string[]): string {
  const step = colors.length > 1 ? 100 / (colors.length - 1) : 100;
  return colors
    .map((color, i) => `<stop offset="${(i * step).toFixed(1)}%" stop-color="${esc(color)}"/>`)
    .join('');
}

function gradientColors(o: WordArtOptions): string[] {
  if (o.colors?.length) return o.colors;
  if (o.fill === 'solid') return [o.color ?? '#ff5c8a', o.color ?? '#ff5c8a'];
  return FILLS[(o.fill ?? 'candy') as Exclude<WordArtFill, 'solid'>] ?? FILLS.candy;
}

/** Deterministic pseudo-random so the same options always draw the same stars. */
function seeded(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function starPath(cx: number, cy: number, r: number): string {
  const points: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.38;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M${points.join('L')}Z`;
}

/** A flame: teardrop path, base at (0,0), tip at (0,-height). */
function flamePath(height: number, width: number): string {
  const h = height;
  const w = width;
  return `M0 0 C ${-w} ${-h * 0.35} ${-w * 0.45} ${-h * 0.72} 0 ${-h} C ${w * 0.5} ${-h * 0.68} ${w} ${-h * 0.3} 0 0 Z`;
}

/**
 * Pure SVG builder — safe to call on the server (no DOM needed).
 */
export function wordArtSvg(options: WordArtOptions): string {
  const text = String(options.text ?? '').trim() || 'sparkle.js';
  const font = options.font ?? DEFAULT_FONT;
  const size = Math.max(12, Math.min(options.size ?? 56, 220));
  const effect = options.effect ?? 'none';
  const fill: WordArtFill = options.fill ?? (effect === 'fire' ? 'fire' : effect === 'ice' ? 'ice' : 'candy');
  const colors = gradientColors({ ...options, fill });
  const glow = Math.max(0, Math.min(options.glow ?? (effect === 'neon' || effect === 'fire' ? 18 : 10), 40));
  const glowColor = options.glowColor ?? (effect === 'fire' ? '#ff7a1a' : effect === 'neon' ? '#95ff77' : (colors[0] ?? '#ff5c8a'));
  const strokeColor = options.strokeColor ?? 'rgba(255,255,255,.85)';
  const strokeWidth = Math.max(0, options.strokeWidth ?? 1.5);
  const sparkleCount = Math.max(0, Math.min(options.sparkles ?? (effect === 'glitter' ? 16 : glow > 0 ? 6 : 0), 24));
  const animation = options.animation ?? (effect === 'fire' ? 'flicker' : 'twinkle');
  const letterSpacing = options.letterSpacing ?? 1;
  const rotate = options.rotate ?? (effect === 'arc' || effect === 'wave' ? -8 : 0);

  const width = Math.round(Math.max(240, text.length * size * 0.62 + size));
  const arcLift = effect === 'arc' ? size * 0.9 : 0;
  const fireRoom = effect === 'fire' ? size * 0.75 : 0;
  const height = Math.round(size * (effect === 'wave' ? 2.1 : 1.9) + arcLift + fireRoom);
  const midY = Math.round(height / 2 + size * 0.18 - fireRoom / 2);
  const scale = `translate(${(width / 2).toFixed(1)} ${midY.toFixed(1)})`;

  const gradientId = 'r';
  const glowId = 'g';
  const grad = `<linearGradient id="${gradientId}" x1="0" y1="0" x2="0.35" y2="1">${stops(colors)}</linearGradient>`;
  const filter =
    glow > 0
      ? `<filter id="${glowId}" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="${(glow / 5).toFixed(2)}"/></filter>`
      : '';

  const textAttrs = (extra = ''): string =>
    `font-family="${esc(font)}" font-size="${size}" font-weight="bold" letter-spacing="${letterSpacing}" text-anchor="middle" ${extra}`;

  const mainFill = `fill="url(#${gradientId})" stroke="${esc(strokeColor)}" stroke-width="${strokeWidth}" paint-order="stroke"`;
  const plain = `<text ${textAttrs(`x="0" y="0" dominant-baseline="middle" ${mainFill}`)}>${esc(text)}</text>`;

  let body: string;
  if (effect === 'wave') {
    const step = size * 0.62;
    const start = -((text.length - 1) * step) / 2;
    body = text
      .split('')
      .map((char, i) => {
        const t = i / Math.max(1, text.length - 1);
        const y = Math.sin(t * Math.PI * 2) * size * 0.22;
        const deg = Math.cos(t * Math.PI * 2) * 12;
        const x = start + i * step;
        return `<text ${textAttrs(`x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${deg.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" ${mainFill}`)}>${esc(char)}</text>`;
      })
      .join('');
  } else if (effect === 'arc') {
    const pathId = 'p';
    const curve = `M${(-width * 0.42).toFixed(1)} ${(size * 0.55).toFixed(1)} Q0 ${(-size * 0.85).toFixed(1)} ${(width * 0.42).toFixed(1)} ${(size * 0.55).toFixed(1)}`;
    body =
      `<path id="${pathId}" d="${curve}" fill="none"/>` +
      `<text ${textAttrs(mainFill)}><textPath href="#${pathId}" startOffset="50%">${esc(text)}</textPath></text>`;
  } else if (effect === 'pixel') {
    // chunky offset copies: the "GIF that got scaled up" look
    const blocks = [
      `<g transform="translate(3 3)" opacity=".55">${plain.replace(/fill="url\(#r\)"/g, `fill="${esc((colors[1] ?? colors[0]) as string)}"`).replace(/stroke="[^"]*"/g, 'stroke="none"')}</g>`,
      `<g transform="translate(-3 -3)" opacity=".35">${plain.replace(/fill="url\(#r\)"/g, `fill="${esc((colors[2] ?? colors[0]) as string)}"`).replace(/stroke="[^"]*"/g, 'stroke="none"')}</g>`,
    ].join('');
    body = `${blocks}<g shape-rendering="crispEdges">${plain}</g>`;
  } else {
    body = plain;
  }

  const shadowLayer =
    effect === 'shadow'
      ? `<g transform="translate(4 5)" opacity=".45">${plain.replace(/fill="url\(#r\)"/g, 'fill="#2a1030"').replace(/stroke="[^"]*"/g, 'stroke="none"')}</g>`
      : '';
  const embossLayer =
    effect === 'emboss'
      ? `<g transform="translate(-2 -2)" opacity=".55">${plain.replace(/fill="url\(#r\)"/g, 'fill="#ffffff"').replace(/stroke="[^"]*"/g, 'stroke="none"')}</g>`
      : '';
  const outlineLayer =
    effect === 'outline'
      ? `<g>${plain.replace(/fill="url\(#r\)"/g, 'fill="none"').replace(/stroke-width="[^"]*"/g, `stroke-width="${Math.max(3, strokeWidth + 2)}"`)}</g>`
      : '';
  const neonLayer =
    effect === 'neon'
      ? `<g fill="none" stroke="${esc(glowColor)}" stroke-width="${Math.max(2, strokeWidth + 1.5)}" opacity=".9">${plain.replace(/fill="url\(#r\)"/g, 'fill="none"')}</g>`
      : '';
  const glowLayer =
    glow > 0
      ? `<g filter="url(#${glowId})" opacity=".85" fill="${esc(glowColor)}" stroke="none">${
          effect === 'arc' || effect === 'wave'
            ? body.replace(/fill="url\(#r\)"/g, `fill="${esc(glowColor)}"`)
            : plain.replace(/fill="url\(#r\)"/g, `fill="${esc(glowColor)}"`)
        }</g>`
      : '';

  const rand = seeded(text.length * 977 + text.charCodeAt(0) * 13 + size + sparkleCount);
  const sparkles =
    sparkleCount > 0
      ? Array.from({ length: sparkleCount }, (_, i) => {
          const x = -width / 2 + 18 + rand() * (width - 36);
          const y = -size * 0.9 + rand() * (size * 1.8);
          const r = size * 0.05 + rand() * size * 0.08;
          const color = effect === 'glitter' ? ['#ffffff', '#fff7c2', colors[i % colors.length] as string][i % 3] : (colors[i % colors.length] as string);
          return `<path class="wa-star" style="animation-delay:${(rand() * 2.2).toFixed(2)}s" d="${starPath(x, y, r)}" fill="${esc(color as string)}"/>`;
        }).join('')
      : '';

  // fire: flames licking up behind the letters, embers on top
  let fireLayer = '';
  if (effect === 'fire') {
    const count = Math.max(5, Math.min(9, text.length));
    const span = Math.min(width * 0.8, text.length * size * 0.62);
    const flames = Array.from({ length: count }, (_, i) => {
      const x = -span / 2 + (span / (count - 1)) * i + (rand() - 0.5) * size * 0.18;
      const h = size * (0.85 + rand() * 0.55);
      const w = h * (0.2 + rand() * 0.1);
      const delay = (rand() * 0.9).toFixed(2);
      return `<path class="wa-flame" style="animation-delay:${delay}s" transform="translate(${x.toFixed(1)} ${(size * 0.42).toFixed(1)})" d="${flamePath(h, w)}" fill="url(#flameGrad)" opacity=".92"/>`;
    }).join('');
    fireLayer =
      `<defs><linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#c2185b"/><stop offset="45%" stop-color="#ff5c3c"/><stop offset="80%" stop-color="#ffb43c"/><stop offset="100%" stop-color="#fff3a8"/></linearGradient></defs>` +
      `<g class="wa-fire">${flames}</g>`;
  }

  // ice: frost shards around the corners
  let iceLayer = '';
  if (effect === 'ice') {
    const shards = Array.from({ length: 7 }, (_, i) => {
      const x = (rand() - 0.5) * width * 0.85;
      const y = (rand() - 0.5) * size * 1.5;
      const r = size * (0.06 + rand() * 0.08);
      return `<path class="wa-ice" style="animation-delay:${(rand() * 1.6).toFixed(2)}s" d="${starPath(x, y, r)}" fill="#ffffff" opacity=".9"/>`;
    }).join('');
    iceLayer = `<g>${shards}</g>`;
  }

  const animated =
    animation === 'twinkle'
      ? `<style>@keyframes wa-twinkle{0%,100%{opacity:.2;transform:scale(.55)}50%{opacity:1;transform:scale(1)}}.wa-star{transform-box:fill-box;transform-origin:center;animation:wa-twinkle 2.4s ease-in-out infinite}</style>`
      : animation === 'bob'
        ? `<style>@keyframes wa-bob{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-4px) rotate(1deg)}}.wa-bob{animation:wa-bob 3.4s ease-in-out infinite}</style>`
        : animation === 'hue'
          ? `<style>@keyframes wa-hue{to{filter:hue-rotate(360deg)}}.wa-hue{animation:wa-hue 6s linear infinite}</style>`
          : animation === 'flicker'
            ? `<style>@keyframes wa-flick{0%,100%{transform:scaleY(1) translateY(0);opacity:.95}35%{transform:scaleY(1.18) translateY(-2px);opacity:1}70%{transform:scaleY(.92) translateY(1px);opacity:.8}}.wa-flame{transform-box:fill-box;transform-origin:bottom center;animation:wa-flick .85s ease-in-out infinite}</style>`
            : '';

  const motionGuard =
    animation !== 'none'
      ? `<style>@media (prefers-reduced-motion: reduce){.wa-star,.wa-flame,.wa-ice,.wa-bob,.wa-hue{animation:none!important}}</style>`
      : '';

  const background =
    options.background && options.background !== 'transparent'
      ? `<rect width="${width}" height="${height}" fill="${esc(options.background)}" rx="10"/>`
      : '';

  const animClass = animation === 'bob' ? ' class="wa-bob"' : animation === 'hue' ? ' class="wa-hue"' : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(options.ariaLabel ?? text)}">${animated}${motionGuard}<defs>${grad}${filter}</defs>${background}<g${animClass} transform="${scale} rotate(${rotate})">${fireLayer}${shadowLayer}${embossLayer}${glowLayer}${neonLayer}${outlineLayer}${body}${iceLayer}${sparkles}</g></svg>`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseSvg(markup: string): SVGElement | null {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName === 'parsererror') return null;
  return root as unknown as SVGElement;
}

/**
 * Creates a WordArt element in the page.
 *
 * ```ts
 * const art = createWordArt({ text: 'FOGO', effect: 'fire', glow: 18 });
 * document.body.append(art.element!);
 * ```
 */
export function createWordArt(options: WordArtOptions): WordArt {
  let current: WordArtOptions = { ...options };
  let svg = wordArtSvg(current);
  let element: SVGElement | null = parseSvg(svg);

  return {
    get element() {
      return element;
    },
    get svg() {
      return svg;
    },
    toDataUri() {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    },
    update(next) {
      current = { ...current, ...next };
      const reduced = prefersReducedMotion() ? { animation: 'none' as WordArtAnimation } : {};
      svg = wordArtSvg({ ...current, ...reduced });
      const fresh = parseSvg(svg);
      if (element && fresh && element.parentNode) {
        element.replaceWith(fresh);
      }
      element = fresh ?? element;
    },
    download(filename = 'wordart.svg') {
      if (typeof document === 'undefined') return;
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    destroy() {
      element?.remove();
      element = null;
    },
  };
}
