import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createSparkleCursor } from './core.js';
import { resolveOptions, DEFAULTS } from './options.js';

beforeAll(() => {
  // jsdom has no PointerEvent
  if (typeof window.PointerEvent === 'undefined') {
    class FakePointerEvent extends MouseEvent {
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
      }
    }
    // @ts-expect-error polyfill de teste
    window.PointerEvent = FakePointerEvent;
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('resolveOptions', () => {
  it('uses the defaults when it gets nothing', () => {
    const opts = resolveOptions();
    expect(opts.density).toBe(DEFAULTS.density);
    expect(opts.colors).toEqual(DEFAULTS.colors);
    expect(opts.gravity).toBe(DEFAULTS.gravity);
  });

  it('sorts [min, max] pairs even when they come inverted', () => {
    const opts = resolveOptions({ size: [9, 3], lifetime: [1200, 200] });
    expect(opts.size).toEqual([3, 9]);
    expect(opts.lifetime).toEqual([200, 1200]);
  });

  it('keeps density/friction/gravity within range', () => {
    const opts = resolveOptions({ density: 99, friction: 4 });
    expect(opts.density).toBe(10);
    expect(opts.friction).toBe(1);
  });

  it('ignora arrays vazios de cor/forma', () => {
    const opts = resolveOptions({ colors: [], shapes: [] });
    expect(opts.colors.length).toBeGreaterThan(0);
    expect(opts.shapes.length).toBeGreaterThan(0);
  });
});

describe('createSparkleCursor', () => {
  it('mounts the canvas and spawns particles on click', () => {
    const sparkles = createSparkleCursor({ density: 0, burstCount: 6 });
    const canvas = document.querySelector('canvas[data-sparklejs]');
    expect(canvas).toBeTruthy();

    sparkles.burst(10, 20, 6);
    expect(sparkles.particleCount).toBe(6);

    sparkles.destroy();
    expect(document.querySelector('canvas[data-sparklejs]')).toBeNull();
    expect(sparkles.particleCount).toBe(0);
  });

  it('respeita density fracionada no pointermove', () => {
    const sparkles = createSparkleCursor({ density: 0.5, burstOnClick: false });
    for (let i = 0; i < 4; i += 1) {
      document.dispatchEvent(new PointerEvent('pointermove', { clientX: i, clientY: i }));
    }
    // 4 movements * 0.5 = 2 sparkles
    expect(sparkles.particleCount).toBe(2);
    sparkles.destroy();
  });

  it('update() is reflected in the options and the canvas z-index', () => {
    const sparkles = createSparkleCursor({ zIndex: 1 });
    sparkles.update({ zIndex: 42, colors: ['#000000'] });
    expect(sparkles.options.zIndex).toBe(42);
    expect(sparkles.options.colors).toEqual(['#000000']);
    expect(sparkles.canvas?.style.zIndex).toBe('42');
    sparkles.destroy();
  });
});

describe('cursor e scrollbar', () => {
  it('esconde o cursor do sistema e limpa no destroy', () => {
    const sparkles = createSparkleCursor({ cursor: { size: 9, color: '#ff5c8a' } });
    expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(true);
    expect(document.head.querySelector('style[data-sparklejs="cursor"]')).toBeTruthy();
    sparkles.destroy();
    expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(false);
    expect(document.head.querySelector('style[data-sparklejs="cursor"]')).toBeNull();
  });

  it('injects scrollbar css with the palette colors and removes it on destroy', () => {
    const sparkles = createSparkleCursor({
      colors: ['#95ff77', '#ff5c8a'],
      scrollbar: { width: 14 },
    });
    const style = document.head.querySelector<HTMLStyleElement>('style[data-sparklejs="scrollbar"]');
    expect(style).toBeTruthy();
    expect(style?.textContent).toContain('#95ff77');
    expect(style?.textContent).toContain('14px');
    sparkles.destroy();
    expect(document.head.querySelector('style[data-sparklejs="scrollbar"]')).toBeNull();
  });

  it('update turns the decorations on and off in real time', () => {
    const sparkles = createSparkleCursor();
    expect(document.head.querySelector('style[data-sparklejs="scrollbar"]')).toBeNull();
    sparkles.update({ scrollbar: true, cursor: true });
    expect(document.head.querySelector('style[data-sparklejs="scrollbar"]')).toBeTruthy();
    expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(true);
    sparkles.update({ scrollbar: false, cursor: false });
    expect(document.head.querySelector('style[data-sparklejs="scrollbar"]')).toBeNull();
    expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(false);
    sparkles.destroy();
  });
});

describe('more modules', () => {
  it('hit counter increments with memory storage', async () => {
    const { createHitCounter } = await import('./counter.js');
    const el = document.createElement('span');
    document.body.appendChild(el);
    const bag = new Map<string, number>();
    const storage = {
      get: (k: string) => (bag.has(k) ? (bag.get(k) as number) : null),
      set: (k: string, v: number) => void bag.set(k, v),
    };
    const c = createHitCounter({ key: 'k', storage, start: 10, el });
    await new Promise((r) => setTimeout(r, 10));
    expect(c.count).toBe(11);
    expect(el.textContent).toBe('000011');
    const again = createHitCounter({ key: 'k', storage, start: 10, increment: false });
    await again.refresh();
    expect(again.count).toBe(11);
  });

  it('playlist do spotify monta o embed certo e remove no destroy', async () => {
    const { createSpotifyPlaylist, embedUrl, parseSpotifyUrl } = await import('./playlist.js');
    expect(parseSpotifyUrl('https://open.spotify.com/playlist/abc123?si=xyz')).toEqual({ kind: 'playlist', id: 'abc123' });
    expect(embedUrl('spotify:playlist:abc123', true)).toContain('/embed/playlist/abc123');

    const p = createSpotifyPlaylist({ url: 'https://open.spotify.com/playlist/abc123', hidden: true });
    expect(p.iframe?.src).toContain('/embed/playlist/abc123');
    expect(document.querySelectorAll('[data-sparklejs="playlist"]').length).toBe(1);
    p.show();
    p.destroy();
    expect(document.querySelectorAll('[data-sparklejs="playlist"]').length).toBe(0);
  });

  it('ambient vira inerte sem canvas (jsdom) em vez de quebrar', async () => {
    const { createSparkleAmbient } = await import('./ambient.js');
    const a = createSparkleAmbient({ count: 5 });
    expect(a.particleCount).toBeGreaterThanOrEqual(0);
    a.destroy();
  });
});

describe('burstOn', () => {
  it('sparkles on element click and turns off with the returned function', () => {
    const sparkles = createSparkleCursor({ burstOnClick: false });
    const btn = document.createElement('button');
    document.body.appendChild(btn);

    const off = sparkles.burstOn(btn, { count: 7 });
    btn.dispatchEvent(new PointerEvent('pointerdown', { clientX: 10, clientY: 10, bubbles: true }));
    expect(sparkles.particleCount).toBe(7);

    off();
    btn.dispatchEvent(new PointerEvent('pointerdown', { clientX: 10, clientY: 10, bubbles: true }));
    expect(sparkles.particleCount).toBe(7);
    sparkles.destroy();
  });

  it('accepts a selector and does not duplicate the global burst', () => {
    const sparkles = createSparkleCursor({ burstCount: 5 });
    const btn = document.createElement('button');
    btn.id = 'alvo';
    document.body.appendChild(btn);

    const off = sparkles.burstOn('#alvo', { count: 3 });
    btn.dispatchEvent(new PointerEvent('pointerdown', { clientX: 5, clientY: 5, bubbles: true }));
    // 3 do burstOn (o global foi barrado pelo stopPropagation)
    expect(sparkles.particleCount).toBe(3);
    off();
    sparkles.destroy();
  });
});

describe('burst spread', () => {
  it('launches particles far enough to cover the configured radius', () => {
    const spawned: { vx: number; vy: number }[] = [];
    const sparkles = createSparkleCursor({
      density: 0,
      burstCount: 0,
      burstShockwave: false,
      onSpawn: (p) => spawned.push({ vx: p.vx, vy: p.vy }),
    });

    sparkles.burst(100, 100, 24, { spread: 600, duration: 1000 });
    expect(spawned.length).toBe(24);

    const speeds = spawned.map((p) => Math.hypot(p.vx, p.vy));
    expect(Math.min(...speeds)).toBeGreaterThan(200);

    // the ring sends particles to every quadrant, not just one side
    const quadrants = [0, 0, 0, 0];
    spawned.forEach((p) => {
      const index = (p.vx >= 0 ? 1 : 0) + (p.vy >= 0 ? 2 : 0);
      quadrants[index] = (quadrants[index] ?? 0) + 1;
    });
    quadrants.forEach((count) => expect(count).toBeGreaterThanOrEqual(4));
    sparkles.destroy();
  });

  it("accepts 'page' and reaches the viewport corners", () => {
    const spawned: { vx: number; vy: number }[] = [];
    const sparkles = createSparkleCursor({
      density: 0,
      burstOnClick: false,
      burstShockwave: false,
      onSpawn: (p) => spawned.push({ vx: p.vx, vy: p.vy }),
    });
    sparkles.burst(0, 0, 12, { spread: 'page', duration: 900 });
    expect(Math.max(...spawned.map((p) => Math.hypot(p.vx, p.vy)))).toBeGreaterThan(400);
    sparkles.destroy();
  });

  it('sanitizes burstSpread in resolveOptions', () => {
    expect(resolveOptions({ burstSpread: -50 }).burstSpread).toBe(0);
    expect(resolveOptions({ burstSpread: 'page' }).burstSpread).toBe('page');
    expect(resolveOptions({}).burstSpread).toBe(DEFAULTS.burstSpread);
  });
});

describe('cursor glow and trail', () => {
  it('accepts every glow mode without throwing', () => {
    const modes = ['off', 'soft', 'neon', 'pulse', 'rainbow', 'aurora', 'orbit', 'halo'] as const;
    const sparkles = createSparkleCursor();
    for (const mode of modes) {
      sparkles.update({ cursor: { shape: 'plus', size: 8, glow: { mode } } });
      expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(true);
    }
    sparkles.destroy();
  });

  it('turns the falling trail on and off', () => {
    const sparkles = createSparkleCursor({ cursor: { shape: 'plus', trail: 'fall' } });
    expect(sparkles.options.cursor).toEqual({ shape: 'plus', trail: 'fall' });
    sparkles.update({ cursor: false });
    expect(document.documentElement.classList.contains('sparklejs-cursor')).toBe(false);
    sparkles.destroy();
  });

  it('merges partial cursor updates instead of wiping shape/glow', () => {
    const sparkles = createSparkleCursor({ cursor: { shape: 'plus', size: 8, glow: { mode: 'neon', blur: 20 } } });
    sparkles.update({ cursor: { size: 12 } });
    const cursor = sparkles.options.cursor as {
      shape: string;
      size: number;
      glow: { mode: string; blur: number };
    };
    expect(cursor.shape).toBe('plus');
    expect(cursor.size).toBe(12);
    expect(cursor.glow.mode).toBe('neon');
    expect(cursor.glow.blur).toBe(20);
    sparkles.destroy();
  });

  it('paints gradient scrollbars with width, radius and hidden buttons', () => {
    const sparkles = createSparkleCursor({
      scrollbar: {
        style: 'gradient',
        thumb: '#111111',
        thumb2: '#222222',
        track: '#333333',
        width: 16,
        radius: 4,
        buttons: false,
      },
    });
    const css = document.head.querySelector<HTMLStyleElement>('style[data-sparklejs="scrollbar"]')?.textContent ?? '';
    expect(css).toContain('linear-gradient');
    expect(css).toContain('#222222');
    expect(css).toContain('16px');
    expect(css).toContain('border-radius: 4px');
    expect(css).toContain('scrollbar-button { display: none');
    sparkles.destroy();
  });
});

describe('ambient modes', () => {
  it('supports rise, fall, drift and swirl', async () => {
    const { createSparkleAmbient } = await import('./ambient.js');
    for (const mode of ['rise', 'fall', 'drift', 'swirl'] as const) {
      const ambient = createSparkleAmbient({ mode, count: 6 });
      expect(ambient.particleCount).toBe(6);
      ambient.destroy();
    }
  });
});
