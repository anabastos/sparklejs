import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createSparkleCursor } from './core.js';
import { resolveOptions, DEFAULTS } from './options.js';

beforeAll(() => {
  // jsdom não tem PointerEvent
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
  it('usa os defaults quando não recebe nada', () => {
    const opts = resolveOptions();
    expect(opts.density).toBe(DEFAULTS.density);
    expect(opts.colors).toEqual(DEFAULTS.colors);
    expect(opts.gravity).toBe(DEFAULTS.gravity);
  });

  it('ordena pares [min, max] mesmo quando vêm invertidos', () => {
    const opts = resolveOptions({ size: [9, 3], lifetime: [1200, 200] });
    expect(opts.size).toEqual([3, 9]);
    expect(opts.lifetime).toEqual([200, 1200]);
  });

  it('não deixa density/friction/gravity fora de faixa', () => {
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
  it('monta o canvas e cria partículas no clique', () => {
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
    // 4 movimentos * 0.5 = 2 faíscas
    expect(sparkles.particleCount).toBe(2);
    sparkles.destroy();
  });

  it('update() reflete nas opções e no z-index do canvas', () => {
    const sparkles = createSparkleCursor({ zIndex: 1 });
    sparkles.update({ zIndex: 42, colors: ['#000000'] });
    expect(sparkles.options.zIndex).toBe(42);
    expect(sparkles.options.colors).toEqual(['#000000']);
    expect(sparkles.canvas?.style.zIndex).toBe('42');
    sparkles.destroy();
  });
});
