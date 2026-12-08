import { describe, expect, it } from 'vitest';
import { createRetro, retroStyle, hexToRgba } from './retro.js';
import { createSign } from './sign.js';
import { createBadge, createUnderConstruction } from './badges.js';
import { createWordArt, wordArtSvg, WORDART_FONTS } from './wordart.js';

const sheet = () => document.querySelector('style[data-sparklejs="retro"]');

describe('retro styles', () => {
  it('paints a dotted border through classes and CSS variables', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const retro = createRetro();
    const undo = retro.apply(el, { border: { style: 'dotted', width: 6, color: '#ff5c8a' } });

    expect(el.classList.contains('sjs-border')).toBe(true);
    expect(el.style.getPropertyValue('--sjs-bs')).toBe('dotted');
    expect(el.style.getPropertyValue('--sjs-bw')).toBe('6px');
    expect(sheet()).not.toBeNull();

    undo();
    expect(el.classList.contains('sjs-border')).toBe(false);
    expect(el.style.getPropertyValue('--sjs-bs')).toBe('');
    retro.destroy();
    expect(sheet()).toBeNull();
  });

  it('accepts every glow preset, including text glow', () => {
    const el = document.createElement('div');
    const retro = createRetro({ glow: { preset: 'neon', color: '#95ff77', text: true } });
    retro.apply(el);
    expect(el.classList.contains('sjs-glow-neon')).toBe(true);
    expect(el.classList.contains('sjs-glow-text')).toBe(true);
    expect(el.style.getPropertyValue('--sjs-gc')).toBe('#95ff77');
    retro.destroy();
  });

  it('blink, pulse and the other animations are real classes', () => {
    const el = document.createElement('span');
    const retro = createRetro({ animation: 'blink' });
    retro.apply(el);
    expect(el.classList.contains('sjs-anim-blink')).toBe(true);
    expect(el.style.getPropertyValue('--sjs-adur')).toBe('1060ms');

    retro.update({ animation: { name: 'pulse', duration: 2400, delay: 100 } });
    expect(el.classList.contains('sjs-anim-pulse')).toBe(true);
    expect(el.classList.contains('sjs-anim-blink')).toBe(false);
    expect(el.style.getPropertyValue('--sjs-adur')).toBe('2400ms');
    expect(el.style.getPropertyValue('--sjs-adelay')).toBe('100ms');
    retro.destroy();
  });

  it('hover glow, lift and border use hover-only classes', () => {
    const el = document.createElement('button');
    const retro = createRetro({ hover: { glow: true, lift: 4, border: '#ffe96b' } });
    retro.apply(el);
    expect(el.classList.contains('sjs-hover-glow')).toBe(true);
    expect(el.classList.contains('sjs-hover-lift')).toBe(true);
    expect(el.classList.contains('sjs-hover-border')).toBe(true);
    expect(el.style.getPropertyValue('--sjs-hlift')).toBe('4px');
    retro.destroy();
  });

  it('retroStyle cleans up everything it injected', () => {
    const el = document.createElement('div');
    const undo = retroStyle(el, { glow: 'hard', border: true });
    expect(el.classList.contains('sjs-glow-hard')).toBe(true);
    undo();
    expect(el.getAttribute('style') ?? '').toBe('');
    expect(sheet()).toBeNull();
  });

  it('applyAll styles a whole selector', () => {
    document.body.innerHTML = '<p class="alvo">1</p><p class="alvo">2</p>';
    const retro = createRetro();
    const undo = retro.applyAll('.alvo', { animation: 'flicker' });
    expect(document.querySelectorAll('.sjs-anim-flicker').length).toBe(2);
    undo();
    expect(document.querySelectorAll('.sjs-anim-flicker').length).toBe(0);
    retro.destroy();
    document.body.innerHTML = '';
  });

  it('hexToRgba converts short and long hex', () => {
    expect(hexToRgba('#ff5c8a', 0.5)).toBe('rgba(255, 92, 138, 0.5)');
    expect(hexToRgba('#f00', 1)).toBe('rgba(255, 0, 0, 1)');
    expect(hexToRgba('tomato', 0.4)).toBe('tomato');
  });
});

describe('signs', () => {
  it('duplicates the text for a seamless scroll and cleans up', () => {
    const sign = createSign({ text: ['✦ welcome ✦', 'best viewed at 800×600'], mode: 'scroll' });
    expect(sign.element).not.toBeNull();
    expect(sign.element?.querySelectorAll('.sjs-sign-item').length).toBe(4);
    sign.destroy();
    expect(document.querySelector('style[data-sparklejs="sign"]')).toBeNull();
  });

  it('swap mode shows one word at a time and cycles', async () => {
    const sign = createSign({ text: ['one', 'two'], mode: 'swap', speed: 600 });
    expect(sign.element?.textContent).toBe('one');
    await new Promise((r) => setTimeout(r, 650));
    expect(sign.element?.textContent).toBe('two');
    sign.destroy();
  });

  it('spin mode renders a single rotating word', () => {
    const sign = createSign({ text: 'FOGO', mode: 'spin', colors: ['#ff5c8a'] });
    expect(sign.element?.classList.contains('sjs-sign-spin')).toBe(true);
    expect(sign.element?.textContent).toBe('FOGO');
    expect(sign.element?.querySelector('span')?.style.color).toBe('rgb(255, 92, 138)');
    sign.destroy();
  });
});

describe('badges', () => {
  it('draws the under construction sign as inline SVG', () => {
    const badge = createBullet();
    expect(badge.img?.src.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(badge.img?.src ?? '')).toContain('UNDER');
    expect(badge.img?.alt).toBe('UNDER CONSTRUCTION');
    badge.destroy();
    expect(document.querySelectorAll('[data-sparklejs="badge"]').length).toBe(0);
  });

  it('accepts a real GIF and a link', () => {
    const badge = createBadge({ kind: 'new', image: 'new.gif', href: 'https://example.com', width: 88 });
    const link = badge.element as HTMLAnchorElement;
    expect(link.tagName).toBe('A');
    expect(link.rel).toBe('noopener noreferrer');
    expect(badge.img?.getAttribute('src')).toBe('new.gif');
    expect(link.style.width).toBe('88px');
    badge.destroy();
  });

  function createBullet() {
    return createUnderConstruction({ animation: 'blink' });
  }
});

describe('word art', () => {
  it('renders the word as plain text with the chosen font and gradient', () => {
    const svg = wordArtSvg({ text: 'sparkle.js', font: WORDART_FONTS[1], size: 64 });
    expect(svg).toContain('>sparkle.js</text>');
    expect(svg).toContain('Impact');
    expect(svg).toContain('font-size="64"');
    expect(svg).toContain('linearGradient');
  });

  it('fire effect draws flames and a flicker animation', () => {
    const svg = wordArtSvg({ text: 'FOGO', effect: 'fire' });
    expect(svg).toContain('wa-flame');
    expect(svg).toContain('wa-flick');
    expect(svg).toContain('>FOGO</text>');
  });

  it('ice, glitter and neon add their own decorations', () => {
    expect(wordArtSvg({ text: 'gelo', effect: 'ice' })).toContain('wa-ice');
    expect(wordArtSvg({ text: 'brilho', effect: 'glitter' })).toContain('wa-star');
    const neon = wordArtSvg({ text: 'neon', effect: 'neon' });
    expect(neon).toContain('stroke-width="3"');
  });

  it('arc and wave lay the letters out', () => {
    expect(wordArtSvg({ text: 'arco', effect: 'arc' })).toContain('textPath');
    const wave = wordArtSvg({ text: 'onda', effect: 'wave' });
    expect((wave.match(/<text/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(wave).toContain('>o</text>');
    expect(wave).toContain('>a</text>');
  });

  it('glow 0 removes the filter and the accessible label follows the text', () => {
    const svg = wordArtSvg({ text: 'oi', glow: 0, sparkles: 0, animation: 'none' });
    expect(svg).not.toContain('<filter');
    expect(svg).toContain('aria-label="oi"');
  });

  it('createWordArt updates the text and exports a data URI', () => {
    const art = createWordArt({ text: 'um', effect: 'fire' });
    const first = art.svg;
    art.update({ text: 'dois' });
    expect(art.svg).not.toBe(first);
    expect(art.svg).toContain('dois');
    expect(art.toDataUri().startsWith('data:image/svg+xml')).toBe(true);
    art.destroy();
  });
});
