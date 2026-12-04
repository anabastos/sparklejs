/**
 * Playlist do Spotify flutuando na página — sem API key, sem SDK, só o embed.
 * O item "Playlist do Spotify" do roadmap de 1999.
 */

export type PlaylistPosition = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

export interface SpotifyPlaylistOptions {
  /** Link do Spotify (playlist, álbum ou faixa). */
  url: string;
  position?: PlaylistPosition;
  width?: number;
  height?: number;
  /** Título mostrado na barrinha (default: "playlist"). */
  title?: string;
  /** Começa escondida (default: false). */
  hidden?: boolean;
  /** Tema escuro do embed (default: true). */
  dark?: boolean;
  /** Começa aberta/recolhida pelo usuário? Persistir não é nosso trabalho. */
  storageKey?: string;
}

export interface SpotifyPlaylist {
  readonly el: HTMLElement | null;
  readonly iframe: HTMLIFrameElement | null;
  show(): void;
  hide(): void;
  toggle(): void;
  destroy(): void;
}

/** Extrai `playlist/album/track` + id de um link do Spotify. */
export function parseSpotifyUrl(url: string): { kind: string; id: string } | null {
  if (!url) return null;
  const cleaned = (String(url).split('?')[0] ?? '').replace(/\/+$/, '');
  const match = cleaned.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/);
  if (match && match[1] && match[2]) return { kind: match[1], id: match[2] };
  const uri = cleaned.match(/^spotify:(playlist|album|track|artist|episode|show):([A-Za-z0-9]+)$/);
  if (uri && uri[1] && uri[2]) return { kind: uri[1], id: uri[2] };
  return null;
}

export function embedUrl(url: string, dark = true): string | null {
  const parsed = parseSpotifyUrl(url);
  if (!parsed) return null;
  const theme = dark ? '&theme=0' : '';
  return `https://open.spotify.com/embed/${parsed.kind}/${parsed.id}?utm_source=generator${theme}`;
}

const OFFSET = 16;

function corner(position: PlaylistPosition): Partial<CSSStyleDeclaration> {
  const vertical = position.startsWith('top') ? { top: `${OFFSET}px` } : { bottom: `${OFFSET}px` };
  const horizontal = position.endsWith('left') ? { left: `${OFFSET}px` } : { right: `${OFFSET}px` };
  return { ...vertical, ...horizontal } as Partial<CSSStyleDeclaration>;
}

/**
 * Monta a playlist flutuante.
 *
 * ```ts
 * const music = createSpotifyPlaylist({ url: 'https://open.spotify.com/playlist/…' });
 * // depois: music.destroy()
 * ```
 */
export function createSpotifyPlaylist(options: SpotifyPlaylistOptions): SpotifyPlaylist {
  if (typeof document === 'undefined' || !options || !options.url) return inertPlaylist();

  const src = embedUrl(options.url, options.dark !== false);
  if (!src) return inertPlaylist();

  const doc = document;
  const width = Math.max(200, Math.min(420, options.width ?? 300));
  const height = Math.max(80, Math.min(380, options.height ?? 152));

  const wrap = doc.createElement('div');
  wrap.dataset.sparklejs = 'playlist';
  Object.assign(wrap.style, {
    position: 'fixed',
    zIndex: '2147482999',
    width: `${width}px`,
    borderRadius: '12px',
    overflow: 'hidden',
    background: 'rgba(16,15,21,.94)',
    border: '1px solid rgba(255,255,255,.12)',
    boxShadow: '0 12px 30px rgba(0,0,0,.45)',
    font: '600 11px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
    color: '#cfc9df',
    ...corner(options.position ?? 'bottom-left'),
  } satisfies Partial<CSSStyleDeclaration>);

  const bar = doc.createElement('div');
  Object.assign(bar.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 8px',
    background: 'linear-gradient(90deg,rgba(29,185,84,.22),rgba(255,92,138,.18))',
    cursor: 'pointer',
  } satisfies Partial<CSSStyleDeclaration>);

  const label = doc.createElement('span');
  label.textContent = '♫ ' + (options.title ?? 'playlist');
  Object.assign(label.style, { flex: '1', letterSpacing: '.06em', textTransform: 'uppercase' } satisfies Partial<CSSStyleDeclaration>);

  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.textContent = '–';
  Object.assign(btn.style, {
    background: 'rgba(255,255,255,.08)',
    border: '0',
    color: '#cfc9df',
    width: '18px',
    height: '18px',
    borderRadius: '5px',
    cursor: 'pointer',
    lineHeight: '1',
    padding: '0',
  } satisfies Partial<CSSStyleDeclaration>);

  bar.appendChild(label);
  bar.appendChild(btn);

  const iframe = doc.createElement('iframe');
  iframe.src = src;
  iframe.width = String(width);
  iframe.height = String(height);
  iframe.loading = 'lazy';
  iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  iframe.title = options.title ?? 'Spotify playlist';
  iframe.style.border = '0';
  iframe.style.display = 'block';

  const body = doc.createElement('div');
  body.style.display = options.hidden ? 'none' : 'block';
  body.appendChild(iframe);

  wrap.appendChild(bar);
  wrap.appendChild(body);
  (doc.body ?? doc.documentElement).appendChild(wrap);

  function setOpen(open: boolean) {
    body.style.display = open ? 'block' : 'none';
    btn.textContent = open ? '–' : '+';
    // encolhe o card quando fecha, pra não ficar um retângulo vazio
    wrap.style.width = open ? `${width}px` : `${width}px`;
  }

  function toggle() {
    setOpen(body.style.display === 'none');
  }

  setOpen(!options.hidden);
  bar.addEventListener('click', toggle);

  return {
    el: wrap,
    iframe,
    show() {
      setOpen(true);
    },
    hide() {
      setOpen(false);
    },
    toggle,
    destroy() {
      bar.removeEventListener('click', toggle);
      wrap.remove();
    },
  };
}

function inertPlaylist(): SpotifyPlaylist {
  return {
    el: null,
    iframe: null,
    show() {},
    hide() {},
    toggle() {},
    destroy() {},
  };
}
