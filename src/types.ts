export type SparkleShape = 'star' | 'dot' | 'cross' | 'heart' | 'snow';

export interface CursorStyleOptions {
  /** Formato do cursor (default: 'star'). Também aceita 'heart', 'snow', 'dot', 'cross'. */
  shape?: SparkleShape;
  /** Tamanho do cursor em px (default: 7). */
  size?: number;
  /** Cor principal (default: primeira cor da paleta). */
  color?: string;
  /** Halo em volta da estrela (default: true). */
  glow?: boolean;
}

export interface ScrollbarStyleOptions {
  /** Cor do "polegar". Default: primeira cor da paleta. */
  thumb?: string;
  /** Cor do polegar com hover. Default: segunda cor da paleta. */
  thumbHover?: string;
  /** Cor do trilho. Default: transparente. */
  track?: string;
  /** Largura em px (default: 10). */
  width?: number;
}

export interface SparkleOptions {
  /** Elemento que escuta o ponteiro. Default: `document`. */
  target?: HTMLElement | Document | null;
  /** Cores usadas em ordem aleatória. */
  colors?: string[];
  /** Formatos sorteados a cada partícula. */
  shapes?: SparkleShape[];
  /** Partículas por evento de movimento (aceita fração: 0.4 = 4 a cada 10 movimentos). */
  density?: number;
  /** Tamanho em px, [min, max]. */
  size?: [number, number];
  /** Tempo de vida em ms, [min, max]. */
  lifetime?: [number, number];
  /** Velocidade inicial em px/s, [min, max] — valor negativo cai. */
  speed?: [number, number];
  /** Gravidade em px/s². */
  gravity?: number;
  /** Resistência do ar (0 = sem atrito, 1 = para na hora). */
  friction?: number;
  /** z-index do canvas. */
  zIndex?: number;
  /** Dispara uma explosão de faíscas ao clicar/tocar. */
  burstOnClick?: boolean;
  /** Quantas faíscas por clique. */
  burstCount?: number;
  /** Se o usuário pediu menos movimento, só faísca no clique (default: true). */
  respectReducedMotion?: boolean;
  /**
   * Troca o cursor do sistema por uma estrela desenhada no canvas.
   * `true` usa o padrão; objeto ajusta tamanho/cor/glow.
   */
  cursor?: boolean | CursorStyleOptions;
  /** Deixa a barra de rolagem da página com a cara da lib. */
  scrollbar?: boolean | ScrollbarStyleOptions;
  /** Chamado quando uma partícula nasce (útil pra debug). */
  onSpawn?: (particle: Readonly<Sparkle>) => void;
}

export type Sparkle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  shape: SparkleShape;
};

export interface BurstOnOptions {
  /** Quantas faíscas por clique (default: `burstCount`). */
  count?: number;
  /** Usa o centro do elemento quando o evento não traz coordenadas (teclado). */
  useCenter?: boolean;
}

export interface SparkleController {
  /** Liga a escuta de eventos e o loop de animação. */
  start(): void;
  /** Desliga (mantém o canvas montado). */
  stop(): void;
  /** Remove canvas, listeners e para o loop. */
  destroy(): void;
  /** Troca opções em tempo real (mescla com as atuais). */
  update(next: Partial<SparkleOptions>): void;
  /** Solta faíscas em (x, y) — default: último ponteiro conhecido. */
  burst(x?: number, y?: number, count?: number): void;
  /**
   * Faz qualquer elemento (ou seletor) soltar faísca no clique — independente
   * do cursor. Devolve a função pra desligar.
   */
  burstOn(
    target: string | Element | Element[] | NodeListOf<Element> | HTMLCollection,
    options?: BurstOnOptions,
  ): () => void;
  /** O canvas montado (null em SSR). */
  readonly canvas: HTMLCanvasElement | null;
  /** Quantas partículas estão vivas agora (útil em teste). */
  readonly particleCount: number;
  /** Opções em uso (cópia). */
  readonly options: Readonly<Required<Omit<SparkleOptions, 'target' | 'onSpawn'>>>;
}
