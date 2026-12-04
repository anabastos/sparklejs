export type SparkleShape = 'star' | 'dot' | 'cross';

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
  /** O canvas montado (null em SSR). */
  readonly canvas: HTMLCanvasElement | null;
  /** Quantas partículas estão vivas agora (útil em teste). */
  readonly particleCount: number;
  /** Opções em uso (cópia). */
  readonly options: Readonly<Required<Omit<SparkleOptions, 'target' | 'onSpawn'>>>;
}
