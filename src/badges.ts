/**
 * 88×31 buttons and the obligatory "under construction" sign.
 *
 * The graphics are generated as inline SVG data URIs, so nothing is fetched
 * from the network, nothing breaks on a dead GeoCities mirror and the colors
 * stay customizable. Pass `image` when you want a real GIF instead.
 */

import { createRetro, type AnimationName, type RetroBorderOptions, type RetroGlowOptions } from './retro.js';

export type BadgeKind =
  | 'under-construction'
  | 'best-viewed'
  | 'y2k'
  | 'notepad'
  | 'webring'
  | 'new'
  | 'email'
  | 'guestbook'
  | 'netscape';

export interface BadgeColors {
  /** Background of the badge. */
  bg?: string;
  /** Text color. */
  ink?: string;
  /** Stripes/accent color. */
  accent?: string;
}

export interface BadgeOptions {
  /** Which classic badge to draw. Default: `'under-construction'`. */
  kind?: BadgeKind;
  /** Text shown when no `image` is given (defaults per kind). */
  label?: string;
  /** Link around the badge. */
  href?: string;
  /** Use your own image (GIF/PNG/SVG URL) instead of the generated one. */
  image?: string;
  /** Animate the badge. Default: none; `'blink'` is very 1999. */
  animation?: AnimationName;
  colors?: BadgeColors;
  border?: boolean | RetroBorderOptions;
  glow?: boolean | RetroGlowOptions;
  /** Pixel width; height follows the aspect ratio. */
  width?: number;
  /** `target` for the link (default `'_blank'` with `rel="noopener"`). */
  target?: string;
}

export interface Badge {
  readonly element: HTMLElement | null;
  readonly img: HTMLImageElement | null;
  destroy(): void;
}

const DEFAULT_LABELS: Record<BadgeKind, string> = {
  'under-construction': 'UNDER CONSTRUCTION',
  'best-viewed': 'BEST VIEWED IN 800×600',
  y2k: 'Y2K COMPLIANT',
  notepad: 'MADE WITH NOTEPAD',
  webring: 'WEBRING MEMBER',
  new: 'NEW!',
  email: 'EMAIL ME',
  guestbook: 'SIGN MY GUESTBOOK',
  netscape: 'NETSCAPE NOW!',
};

const KIND_COLORS: Record<BadgeKind, Required<BadgeColors>> = {
  'under-construction': { bg: '#ffe96b', ink: '#2a1030', accent: '#ff8a3c' },
  'best-viewed': { bg: '#20315e', ink: '#ffffff', accent: '#7aa2ff' },
  y2k: { bg: '#101018', ink: '#95ff77', accent: '#5ce1ff' },
  notepad: { bg: '#ffffff', ink: '#20315e', accent: '#9ec9ff' },
  webring: { bg: '#6b3fa0', ink: '#ffe96b', accent: '#ff5c8a' },
  new: { bg: '#ffffff', ink: '#e0003e', accent: '#ffe96b' },
  email: { bg: '#ffffff', ink: '#2a4b9b', accent: '#9ec9ff' },
  guestbook: { bg: '#fff0f6', ink: '#c2185b', accent: '#ffb3d1' },
  netscape: { bg: '#0b1f4d', ink: '#ffffff', accent: '#5ce1ff' },
};

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

/** The striped construction sign: caution tape frame, hard hat, big text. */
function constructionSvg(label: string, colors: Required<BadgeColors>): string {
  const { bg, ink, accent } = colors;
  const lines = label.split(/\s+/);
  const first = lines.slice(0, Math.ceil(lines.length / 2)).join(' ');
  const second = lines.slice(Math.ceil(lines.length / 2)).join(' ');

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96" role="img" aria-label="${esc(label)}">
  <defs>
    <pattern id="tape" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="20" height="20" fill="${bg}"/>
      <rect width="9" height="20" fill="${accent}"/>
    </pattern>
  </defs>
  <rect width="320" height="96" fill="url(#tape)"/>
  <rect x="8" y="8" width="304" height="80" rx="6" fill="${ink}"/>
  <text x="160" y="44" text-anchor="middle" fill="${bg}" font-family="'Comic Sans MS','Trebuchet MS',Verdana,sans-serif" font-size="20" font-weight="bold" letter-spacing="1">${esc(first)}</text>
  <text x="160" y="70" text-anchor="middle" fill="${bg}" font-family="'Comic Sans MS','Trebuchet MS',Verdana,sans-serif" font-size="20" font-weight="bold" letter-spacing="1">${esc(second)}</text>
</svg>`;
}

/** A classic 88×31 button. */
function buttonSvg(label: string, colors: Required<BadgeColors>): string {
  const words = label.split(/\s+/);
  const first = words.slice(0, Math.ceil(words.length / 2)).join(' ');
  const second = words.slice(Math.ceil(words.length / 2)).join(' ');
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31" viewBox="0 0 88 31" role="img" aria-label="${esc(label)}">
  <rect width="88" height="31" fill="${colors.bg}"/>
  <rect x="0.5" y="0.5" width="87" height="30" fill="none" stroke="${colors.accent}" stroke-width="1"/>
  <text x="44" y="${second ? 14 : 19}" text-anchor="middle" fill="${colors.ink}" font-family="Verdana,Tahoma,sans-serif" font-size="8" font-weight="bold">${esc(first)}</text>
  ${second ? `<text x="44" y="24" text-anchor="middle" fill="${colors.ink}" font-family="Verdana,Tahoma,sans-serif" font-size="8" font-weight="bold">${esc(second)}</text>` : ''}
</svg>`;
}

/**
 * Creates a badge.
 *
 * ```ts
 * createBadge({ kind: 'under-construction', animation: 'blink' });
 * ```
 */
export function createBadge(options: BadgeOptions = {}): Badge {
  if (typeof document === 'undefined' || !document.body) {
    return { element: null, img: null, destroy() {} };
  }

  const kind = options.kind ?? 'under-construction';
  const label = options.label ?? DEFAULT_LABELS[kind];
  const colors = { ...KIND_COLORS[kind], ...(options.colors ?? {}) };
  const src = options.image ?? dataUri(kind === 'under-construction' ? constructionSvg(label, colors) : buttonSvg(label, colors));

  const el = document.createElement(options.href ? 'a' : 'span');
  el.className = 'sjs-badge';
  el.setAttribute('data-sparklejs', 'badge');
  if (options.href) {
    const link = el as HTMLAnchorElement;
    link.href = options.href;
    link.target = options.target ?? '_blank';
    link.rel = 'noopener noreferrer';
  }

  const img = document.createElement('img');
  img.src = src;
  img.alt = label;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.style.display = 'block';
  img.style.width = '100%';
  img.style.height = 'auto';
  img.style.imageRendering = kind === 'under-construction' ? 'auto' : 'pixelated';

  const defaultWidth = kind === 'under-construction' ? 320 : 88;
  el.style.display = 'inline-block';
  el.style.maxWidth = '100%';
  el.style.width = `${options.width ?? defaultWidth}px`;
  el.style.lineHeight = '0';
  el.appendChild(img);

  const retro = createRetro();
  retro.apply(el, {
    border: options.border,
    glow: options.glow,
    animation: options.animation,
  });

  return {
    element: el,
    img,
    destroy() {
      retro.destroy();
      el.remove();
    },
  };
}

/** Shortcut for the sign nobody ever removed: under construction, forever. */
export function createUnderConstruction(options: Omit<BadgeOptions, 'kind'> = {}): Badge {
  return createBadge({ animation: 'blink', ...options, kind: 'under-construction' });
}
