/**
 * Contador de visitas de 1999 — mas com storage plugável.
 *
 * Sem backend, `localStorage` serve de contador "de mentirinha" (para aquele
 * rodapé fofo). Com backend, passe um `storage` que fale com a sua API.
 */

export interface CounterStorage {
  get(key: string): number | string | null | Promise<number | string | null>;
  set(key: string, value: number): void | Promise<void>;
}

export interface HitCounterOptions {
  /** Chave usada nos dois lados (default: `sparklejs:hits`). */
  key?: string;
  /** `local` (default), `none` (só memória) ou um adaptador seu. */
  storage?: CounterStorage | 'local' | 'none';
  /** Valor inicial quando a chave está vazia (default: 1336). */
  start?: number;
  /** Incrementa ao criar (default: true). Desligue pra só ler. */
  increment?: boolean;
  /** Elemento onde o número é escrito (opcional). */
  el?: HTMLElement | null;
  /** Formata o número (default: 6 dígitos com zero à esquerda). */
  format?: (count: number) => string;
}

export interface HitCounter {
  /** Último valor conhecido. */
  readonly count: number;
  /** Escreve o número no elemento e devolve o contador. */
  mount(el: HTMLElement | null): number;
  /** Relê do storage (útil depois de um POST no seu backend). */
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
    localStorage.getItem(DEFAULT_KEY); // pode lançar em modo privado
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
 * // rodapé: "você é o visitante número 001337"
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
    // fire-and-forget: não bloqueia a página
    void (async () => {
      try {
        await load();
        count += 1;
        await save();
        paint();
      } catch {
        /* storage quebrado não pode derrubar o site */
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
