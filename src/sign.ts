/**
 * Colorful signs ("letreiros") — the marquee, the word carousel and the
 * spinning WordArt loop, with the CSS animation living in one shared
 * stylesheet and an accessible plain-text fallback.
 */

import { createRetro, type RetroBorderOptions, type RetroGlowOptions } from './retro.js';

export type SignMode = 'scroll' | 'swap' | 'spin';

export interface SignOptions {
  /** One line, or a list of words to cycle through. */
  text: string | string[];
  /** Wraps the sign in a link. */
  href?: string;
  /** `'scroll'` (default) is the classic marquee, `'swap'` changes words, `'spin'` rotates the word in 3D. */
  mode?: SignMode;
  /** Scroll speed in px/s (default: 90) or, in `swap` mode, ms per word (default: 2200). */
  speed?: number;
  /** Palette used per word in `swap`/`spin` mode. */
  colors?: string[];
  /** Background — any CSS background value. Default: `'#2a1030'`. */
  background?: string;
  /** Default text color. Default: `'#ffe96b'`. */
  textColor?: string;
  /** Font size in px. Default: `20`. */
  fontSize?: number;
  /** Height in px. Default: `56`. */
  height?: number;
  border?: boolean | RetroBorderOptions;
  glow?: boolean | RetroGlowOptions;
  /** Stop the motion while the pointer is over the sign (default: true). */
  pauseOnHover?: boolean;
  /** With `prefers-reduced-motion`, show the text still (default: true). */
  respectReducedMotion?: boolean;
  /** Extra class on the wrapper. */
  className?: string;
}

export interface Sign {
  readonly element: HTMLElement | null;
  readonly text: string[];
  start(): void;
  stop(): void;
  destroy(): void;
  setText(next: string | string[]): void;
}

const DEFAULTS = {
  mode: 'scroll' as SignMode,
  speed: 90,
  colors: ['#ffe96b', '#ff5c8a', '#95ff77', '#5ce1ff', '#ffb3d1'],
  background: '#2a1030',
  textColor: '#ffe96b',
  fontSize: 20,
  height: 56,
  pauseOnHover: true,
  respectReducedMotion: true,
};

/** Sign stylesheets are shared between every sign on the page. */
let refCount = 0;

function css(): string {
  return `
.sjs-sign {
  position: relative;
  display: block;
  overflow: hidden;
  box-sizing: border-box;
  padding: 0 12px;
  line-height: var(--sjs-sign-h, 56px);
  font-family: "Comic Sans MS", "Comic Sans", "Chalkboard SE", "Trebuchet MS", system-ui, sans-serif;
  text-align: center;
  text-decoration: none;
  white-space: nowrap;
  color: var(--sjs-sign-ink, #ffe96b);
  background: var(--sjs-sign-bg, #2a1030);
  border-radius: 6px;
}
.sjs-sign-track { display: inline-flex; align-items: center; gap: 0; min-width: 100%; }
.sjs-sign-item { display: inline-block; padding: 0 22px; will-change: transform; }
.sjs-sign-scroll .sjs-sign-track { animation: sjs-sign-scroll var(--sjs-sign-dur, 18s) linear infinite; }
.sjs-sign-paused .sjs-sign-track { animation-play-state: paused; }
.sjs-sign-swap .sjs-sign-item { animation: sjs-sign-pop .45s ease-out; }
.sjs-sign-spin { perspective: 620px; }
.sjs-sign-spin .sjs-sign-item { animation: sjs-sign-spin 4.2s linear infinite; transform-style: preserve-3d; }
@keyframes sjs-sign-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes sjs-sign-pop { from { opacity: 0; transform: scale(.82) rotate(-2deg); } to { opacity: 1; transform: none; } }
@keyframes sjs-sign-spin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .sjs-sign-track, .sjs-sign-item { animation: none !important; transform: none !important; }
}
@media (max-width: 520px) {
  .sjs-sign { font-size: min(var(--sjs-sign-fs, 20px), 16px); }
}
`.trim();
}

function ensureStyle(): HTMLStyleElement | null {
  if (typeof document === 'undefined' || !document.head) return null;
  const found = document.querySelector<HTMLStyleElement>('style[data-sparklejs="sign"]');
  if (found) {
    refCount += 1;
    return found;
  }
  const el = document.createElement('style');
  el.dataset.sparklejs = 'sign';
  el.textContent = css();
  document.head.appendChild(el);
  refCount += 1;
  return el;
}

function releaseStyle(el: HTMLStyleElement | null): void {
  if (!el) return;
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0) el.remove();
}

function toList(text: string | string[]): string[] {
  const list = Array.isArray(text) ? text : [text];
  const clean = list.map((line) => String(line ?? '').trim()).filter(Boolean);
  return clean.length ? clean : ['✦'];
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Creates a sign.
 *
 * ```ts
 * createSign({ text: ['✦ welcome ✦', 'best viewed at 800×600'], mode: 'swap' });
 * ```
 */
export function createSign(options: SignOptions): Sign {
  if (typeof document === 'undefined' || !document.head) {
    return {
      element: null,
      text: toList(options.text),
      start() {},
      stop() {},
      destroy() {},
      setText() {},
    };
  }

  const mode = options.mode ?? DEFAULTS.mode;
  const colors = options.colors?.length ? options.colors : DEFAULTS.colors;
  const reduced = (options.respectReducedMotion ?? DEFAULTS.respectReducedMotion) && prefersReducedMotion();
  let words = toList(options.text);
  let timer: ReturnType<typeof setInterval> | null = null;
  let index = 0;

  const style = ensureStyle();
  const retro = createRetro();
  const el = document.createElement(options.href ? 'a' : 'div');
  el.className = ['sjs-sign', `sjs-sign-${mode}`, options.className ?? ''].filter(Boolean).join(' ');
  if (options.href) {
    (el as HTMLAnchorElement).href = options.href;
  }
  // a screen reader should read the sign once, not the duplicated copy
  el.setAttribute('aria-label', words.join(' · '));
  el.style.setProperty('--sjs-sign-bg', options.background ?? DEFAULTS.background);
  el.style.setProperty('--sjs-sign-ink', options.textColor ?? DEFAULTS.textColor);
  el.style.setProperty('--sjs-sign-fs', `${options.fontSize ?? DEFAULTS.fontSize}px`);
  el.style.setProperty('--sjs-sign-h', `${options.height ?? DEFAULTS.height}px`);

  retro.apply(el, { border: options.border, glow: options.glow });

  const track = document.createElement('div');
  track.className = 'sjs-sign-track';
  el.appendChild(track);

  function paintItems(): void {
    track.textContent = '';
    const list = mode === 'scroll' ? [...words, ...words] : [words[index % words.length] ?? ''];
    list.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'sjs-sign-item';
      span.textContent = word;
      span.style.color = colors[i % colors.length] as string;
      span.style.textShadow = `0 0 8px ${colors[i % colors.length]}, 0 0 18px ${colors[i % colors.length]}`;
      if (mode === 'scroll' && i >= words.length) span.setAttribute('aria-hidden', 'true');
      track.appendChild(span);
    });
    el.setAttribute('aria-label', words.join(' · '));
  }

  paintItems();

  function measure(): void {
    if (mode !== 'scroll') return;
    const width = track.scrollWidth / 2;
    const speed = Math.max(10, options.speed ?? DEFAULTS.speed);
    if (width > 0) el.style.setProperty('--sjs-sign-dur', `${Math.round(width / speed)}s`);
  }

  function start(): void {
    if (mode !== 'swap' || reduced) return;
    stop();
    timer = setInterval(() => {
      index = (index + 1) % words.length;
      paintItems();
    }, Math.max(600, options.speed ?? 2200));
  }

  function stop(): void {
    if (timer) clearInterval(timer);
    timer = null;
  }

  if (mode === 'scroll') {
    // layout is only known after mount; measure on the next frame
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb: () => void) => setTimeout(cb, 16);
    raf(measure);
    if (typeof window !== 'undefined') window.addEventListener('resize', measure);
  }
  start();

  if ((options.pauseOnHover ?? DEFAULTS.pauseOnHover) && mode === 'scroll') {
    el.addEventListener('mouseenter', () => el.classList.add('sjs-sign-paused'));
    el.addEventListener('mouseleave', () => el.classList.remove('sjs-sign-paused'));
  }

  return {
    element: el,
    get text() {
      return [...words];
    },
    start,
    stop,
    setText(next) {
      words = toList(next);
      index = 0;
      paintItems();
      measure();
    },
    destroy() {
      stop();
      if (typeof window !== 'undefined') window.removeEventListener('resize', measure);
      retro.destroy();
      releaseStyle(style);
      el.remove();
    },
  };
}
