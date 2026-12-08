/**
 * The 1999 visitor counter — with pluggable storage.
 *
 * Sem backend, `localStorage` serve de contador "de mentirinha" (para aquele
 * cute footer). With a backend, pass a `storage` that talks to your API.
 */

export interface CounterStorage {
  get(key: string): number | string | null | Promise<number | string | null>;
  set(key: string, value: number): void | Promise<void>;
}

export interface HitCounterOptions {
  /** Chave usada nos dois lados (default: `sparklejs:hits`). */
  key?: string;
  /** `local` (default), `none` (memory only) or your own adapter. */
  storage?: CounterStorage | 'local' | 'none';
  /** Starting value when the key is empty (default: 1336). */
  start?: number;
  /** Increments on create (default: true). Turn it off to only read. */
  increment?: boolean;
  /** Element where the number is written (optional). */
  el?: HTMLElement | null;
  /** Formats the number (default: 6 digits, zero padded). */
  format?: (count: number) => string;
}

export interface HitCounter {
  /** Último valor conhecido. */
  readonly count: number;
  /** Writes the number into the element and returns the counter. */
  mount(el: HTMLElement | null): number;
  /** Re-reads from storage (useful after a POST to your backend). */
  refresh(): Promise<number>;
  destroy(): void;
}

const DEFAULT_KEY = 'sparklejs:hits';

function memoryStorage(): CounterStorage {
  const bag = new Map<string, number>();
  return {
    get: (key) => (bag.has(key) ? (bag.get(key) as number) : null),
    set: (key, value) => {
      bag.set(key, value);
    },
  };
}

function localAdapter(): CounterStorage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    localStorage.getItem(DEFAULT_KEY); // may throw in private mode
    return {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, String(value)),
    };
  } catch {
    return null;
  }
}

function padSix(count: number): string {
  return String(count).padStart(6, '0');
}

/**
 * Cria o contador de visitas.
 *
 * ```ts
 * const hits = createHitCounter({ el: document.getElementById('hits') });
 * // footer: "you are visitor number 001337"
 * ```
 */
export function createHitCounter(options: HitCounterOptions = {}): HitCounter {
  const key = options.key ?? DEFAULT_KEY;
  const storage =
    options.storage === 'none'
      ? memoryStorage()
      : options.storage && options.storage !== 'local'
        ? options.storage
        : (localAdapter() ?? memoryStorage());
  const format = options.format ?? padSix;

  let count = Math.max(0, Math.round(options.start ?? 1336));
  let target: HTMLElement | null = options.el ?? null;

  function paint() {
    if (target) target.textContent = format(count);
  }

  async function load(): Promise<number> {
    const raw = await storage.get(key);
    const parsed = Number(raw);
    count = Number.isFinite(parsed) && parsed > 0 ? parsed : Math.max(0, Math.round(options.start ?? 1336));
    return count;
  }

  async function save(): Promise<void> {
    await storage.set(key, count);
  }

  if (options.increment !== false) {
    // fire-and-forget: never blocks the page
    void (async () => {
      try {
        await load();
        count += 1;
        await save();
        paint();
      } catch {
        /* broken storage must not take the site down */
      }
    })();
  } else {
    void (async () => {
      try {
        await load();
        paint();
      } catch {
        /* noop */
      }
    })();
  }

  paint();

  return {
    get count() {
      return count;
    },
    mount(el) {
      target = el;
      paint();
      return count;
    },
    async refresh() {
      await load();
      paint();
      return count;
    },
    destroy() {
      target = null;
    },
  };
}
