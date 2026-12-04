<p align="center">
  <img src="logo.gif" alt="sparkle.js" width="300" />
</p>

<p align="center">
  <b>O rastro de faíscas dos sites de 1999 — feito direito, em canvas.</b><br />
  <a href="https://anabastos.github.io/sparklejs/">documentação e playground</a> ·
  <a href="https://www.npmjs.com/package/sparklejs">npm</a> ·
  <a href="https://github.com/anabastos/sparklejs/issues">issues</a>
</p>

```bash
npm i sparklejs
```

```ts
import { createSparkleCursor } from 'sparklejs';

const sparkles = createSparkleCursor({
  colors: ['#95ff77', '#ff5c8a', '#7aa2ff'],
  density: 1.2,
});

// quando quiser: sparkles.destroy()
```

```tsx
// React
import { SparkleCursor } from 'sparklejs/react';

export const App = () => <SparkleCursor density={1.4} gravity={90} />;
```

## Por que não é mais um trecho de jQuery de 2005

O clássico (o "Tinkerbell magic sparkle" do mf2fm) cria **120 divs** e move cada uma no `setInterval`.
Funciona, mas: 120 nós no DOM, sem física, sem respeito a `prefers-reduced-motion` e matando a bateria
do celular.

Aqui é um **canvas único**, partículas com velocidade/gravidade/atrito de verdade e tudo limpo no
`destroy()`:

- **um canvas** em `position: fixed`, `pointer-events: none`, `devicePixelRatio` limitado a 2.5;
- **loop que dorme**: para o `requestAnimationFrame` quando não há partícula viva e pausa com a aba
  escondida;
- **`prefers-reduced-motion`**: com *reduce*, nada segue o mouse — só o clique solta faísca (dá pra
  desligar com `respectReducedMotion: false`);
- **sem canvas** (SSR, jsdom antigo) o controller vira inerte em vez de explodir o import;
- **teto de 400 partículas** pra `density: 10` não travar a página;
- **zero dependências**, ~4,5 kb minificado.

## API

### `createSparkleCursor(options?)`

Devolve um controller com `burst(x?, y?, count?)`, `update(opções)`, `start()`, `stop()`,
`destroy()`, `particleCount` e `canvas`.

| opção | default | o que faz |
|---|---|---|
| `target` | `document` | elemento que escuta o ponteiro |
| `colors` | 5 cores | paleta sorteada por partícula |
| `shapes` | `star, dot, cross` | formatos sorteados |
| `density` | `1` | faíscas por movimento (aceita fração: `0.4`) |
| `size` | `[2, 5]` | tamanho em px, `[min, max]` |
| `lifetime` | `[500, 1100]` | vida em ms |
| `speed` | `[12, 55]` | velocidade inicial px/s |
| `gravity` | `90` | aceleração pra baixo (negativo sobe) |
| `friction` | `0.86` | atrito, 0–1 |
| `burstOnClick` | `true` | explosão no clique/tap |
| `burstCount` | `14` | faíscas por clique |
| `zIndex` | `2147483000` | empilhamento do canvas |
| `respectReducedMotion` | `true` | respeita o *reduce motion* do sistema |
| `cursor` | `false` | troca o cursor do sistema por uma estrela: `true` ou `{ size, color, glow }` |
| `scrollbar` | `false` | pinta a barra de rolagem: `true` ou `{ thumb, thumbHover, track, width }` |
| `onSpawn` | — | callback por partícula (debug) |

### React

```tsx
import { SparkleCursor, useSparkleCursor } from 'sparklejs/react';

// componente: monta e desmonta com o ciclo de vida
<SparkleCursor colors={['#95ff77']} density={1.2} />

// hook: devolve o controller pra você soltar faísca onde quiser
const sparkles = useSparkleCursor({ burstOnClick: false });
<button onClick={(e) => sparkles.current?.burst(e.clientX, e.clientY)}>plim</button>
```

`SparkleCursor` é um componente que **não renderiza nada** (`return null`) — pode ficar em qualquer
lugar da árvore.

## Burst em qualquer elemento

O `burstOn()` separa o efeito do cursor: qualquer elemento (ou seletor) solta faísca no clique.

```ts
const sparkles = createSparkleCursor();

sparkles.burstOn(document.querySelector('#salvar'), { count: 20 }); // um botão
const off = sparkles.burstOn('button, a', { count: 12 });            // todos
off(); // desliga
```

- funciona com `Element`, array, `NodeList`, `HTMLCollection` ou seletor CSS;
- coordenadas vêm do clique; com teclado (sem coordenadas) usa o centro do elemento (`useCenter`);
- `stopPropagation` + marcação interna evitam faísca duplicada quando o `burstOnClick` global está ligado.

## Cursores fofos

O ponteiro pode virar estrela, coração, floco de neve, bolinha ou cruz:

```ts
createSparkleCursor({
  cursor: { shape: 'heart', size: 9, color: '#ff5c8a', glow: true },
});
```

| shape | vira |
|---|---|
| `star` | ✦ estrela de 4 pontas girando (default) |
| `heart` | ♥ coração |
| `snow` | ❄ floco de neve de 6 pontas |
| `dot` | ● bolinha |
| `cross` | ✚ cruz |

O ponteiro do sistema some (`.sparklejs-cursor`) e o `destroy()` devolve tudo ao normal.

## Animações (faíscas sozinhas)

`createSparkleAmbient()` solta partículas que sobem devagar e renascem embaixo — o "objetos se movendo"
do roadmap antigo, agora com coração e neve:

```ts
createSparkleAmbient({ shapes: ['heart'], colors: ['#ff5c8a', '#ff8fb0'], count: 26 });
```

Presets que a doc mostra: **corações caindo**, **neve**, **estrelas subindo** e **confete**.
Respeita `prefers-reduced-motion` (não anima pra quem pediu menos movimento).

## Contador de visitas

```ts
createHitCounter({ el: document.getElementById('hits'), key: 'meu-site' });
// rodapé: "você é o visitante número 001337"
```

`localStorage` por padrão; passe `storage: { get, set }` pra falar com a sua API (o padrão "de
mentirinha" continua funcionando). `storage: 'none'` guarda só em memória.

## Playlist do Spotify

```ts
createSpotifyPlaylist({ url: 'https://open.spotify.com/playlist/…', position: 'bottom-left' });
```

Embed oficial (sem API key, sem SDK), com barrinha pra abrir/fechar e `destroy()`.

## Extras de 1999 (mas sem jQuery)

```ts
createSparkleCursor({
  cursor: { size: 8, glow: true },        // cursor vira estrela (nativo some)
  scrollbar: { width: 12, track: '#1a1017' }, // barra de rolagem combinando
});
```

- **cursor**: esconde o ponteiro do sistema via classe (`.sparklejs-cursor`) e desenha a estrela no mesmo
  canvas; `destroy()` devolve o cursor normal;
- **scrollbar**: injeta um `<style>` com `::-webkit-scrollbar` + `scrollbar-color` pro Firefox, usando as
  cores da paleta; sai junto no `destroy()` — nenhum CSS fica vazando.

## Presets que a doc mostra

- **geocities** — estrelas verdes/amarelas caindo devagar
- **rave** — rosa/verde/azul subindo (gravidade negativa)
- **neve** — bolinhas brancas caindo rápido
- **fogo** — amarelo/laranja subindo

## Desenvolvimento

```bash
npm install
npm run test        # vitest + jsdom (7 testes: opções, spawn, density, update, destroy)
npm run typecheck   # tsc --noEmit
npm run build       # tsup → dist/ (esm + cjs + d.ts)
npm run docs        # serve a doc (precisa de servidor estático na raiz)
```

O `index.html` da raiz é a documentação publicada no GitHub Pages e importa
`vendor/sparklejs.js` — que é o bundle do `src/`
(`npx esbuild src/index.ts --bundle --format=esm --minify --outfile=vendor/sparklejs.js`).
Lembre de regerar depois de mexer no código.

## Roadmap do README antigo

- [x] Sparkling cursor
- [x] Burst on click
- [x] Custom cursor (`cursor: true`)
- [x] Hit counter (`createHitCounter`, com `storage` plugável)
- [x] Playlist do Spotify (`createSpotifyPlaylist`)
- [x] Scrollbar customizada (`scrollbar: true`)
- [x] Objetos se movendo / animações (`createSparkleAmbient`)

## Licença

WTFPL — faz o que quiser, como a internet dos anos 90.
