<p align="center">
  <img src="logo.gif" alt="sparkle.js" width="300" />
</p>

<p align="center">
  <b>The sparkle trail of 1999 websites — done right, on canvas.</b><br />
  <a href="https://anabastos.github.io/sparklejs/">docs &amp; playground</a> ·
  <a href="https://www.npmjs.com/package/sparklejs">npm</a> ·
  <a href="https://github.com/anabastos/sparklejs/issues">issues</a> ·
  <a href="./CONTRIBUTING.md">contributing</a>
</p>

We're inspired by the "anti-design brutalism" to make this lib and we think that the nostalgia can have positive impact on the creativity and open a little bit the concept of what is good or bad design.

```bash
npm i sparklejs
```

```ts
import { createSparkleCursor } from 'sparklejs';

const sparkles = createSparkleCursor({
  colors: ['#95ff77', '#ff5c8a', '#7aa2ff'],
  density: 1.2,
});

// when you are done: sparkles.destroy()
```

```tsx
// React
import { SparkleCursor } from 'sparklejs/react';

export const App = () => <SparkleCursor density={1.4} gravity={90} />;
```

**Zero runtime dependencies · ~16 kb gzipped · vanilla + React · mobile friendly · SSR safe · WTFPL.**

---

## What it looks like

Every panel of the [docs page](https://anabastos.github.io/sparklejs/) is a live demo, so here are prints of it.

![the sparkle.js docs page — dotted borders, WordArt logo, marquee bar and the sparkle trail following the mouse](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/docs-hero.png)

**the trail** — `createSparkleCursor()` over the whole page, with the playground sliders on the left:

![playground: density, size, lifetime, gravity, colors, shapes and presets next to a live sparkle trail](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/playground.png)

**the click burst** — an even ring of 18 sparkles plus the expanding shockwave:

![click burst: a green shockwave circle growing from the click point with colorful particles in a ring](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/click-burst.png)

**a custom cursor** — star shape with `glow: { mode: 'aurora' }`:

![a glowing pink star cursor with colored ghost copies drifting around it](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/cursor-glow.png)

**`createRetro()`** — dotted borders, glow, blinking and hover on any element:

![borders panel: a dotted pink box being styled live, with the equivalent JS object in a code block](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/retro-borders.png)

**`createSign()`** — the marquee, one color per word:

![a dark marquee sign with glowing pink, green and blue words scrolling past](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/marquee-signs.png)

**`createBadge()`** — 88×31 buttons and the eternal under construction sign, all inline SVG:

![badge gallery: under construction, best viewed in 800x600, y2k compliant, made with notepad, webring member, new, email, guestbook, netscape](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/badges.png)

**`createWordArt()`** — you type "sparkle", it hands back an SVG with a fire effect, candy fill and glow:

![word art editor: text input "sparkle", effect fire, fill candy, and the resulting sparkly SVG on the right](https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/word-art.png)

**on a phone** (390 px) — the same page, no horizontal scroll:

<img src="https://raw.githubusercontent.com/anabastos/sparklejs/master/screenshots/mobile.png" alt="the docs page on a 390 px viewport: nav chips wrapped into rows, then the hero and the intro" width="390" />

---

## What's in the box

| | what it gives you |
|---|---|
| **`createSparkleCursor()`** | canvas particle trail, page-wide click burst, custom cursor with 9 shapes and 8 glow modes, falling-dot trail, themed scrollbar, `burstOn()` for any element |
| **`createSparkleAmbient()`** | background sparkles with 4 movement modes — hearts, snow, stars, confetti, bubbles, sakura, fireflies, balloons, rain |
| **`createRetro()`** | dotted/dashed/double borders, glow presets, blinking and other animations, glowing hover states — on any element |
| **`createSign()`** | the marquee: scrolling text, a word carousel or a word spinning on its axis |
| **`createBadge()`** | classic 88×31 buttons and the eternal **under construction** sign, generated as inline SVG |
| **`createWordArt()`** | sparkly SVG lettering: gradients, glow, fire, ice, glitter, neon, arc, wave, pixel |
| **`createHitCounter()`** | visitor counter, `localStorage` by default, your API when you plug one in |
| **`createSpotifyPlaylist()`** | floating Spotify embed (no API key, no SDK) |

Everything is disposable: every factory returns something with `destroy()` (or an "off" function) that removes classes, CSS variables, listeners and injected markup — nothing leaks.

---

## Sparkle cursor

```ts
import { createSparkleCursor } from 'sparklejs';

const sparkles = createSparkleCursor({
  colors: ['#ff5c8a', '#95ff77'],
  shapes: ['star', 'dot', 'cross'],
  density: 1.2,          // 0.4 = a sparkle every 10th movement
  gravity: 90,           // negative rises
  cursor: { shape: 'heart', size: 9, glow: { mode: 'aurora' } },
  burstSpread: 'page',   // clicks cross the whole viewport
  scrollbar: { width: 12, thumb: '#ff5c8a' },
});
```

| option | default | what it does |
|---|---|---|
| `target` | `document` | element that listens to the pointer |
| `colors` | 5 colors | palette, picked per particle |
| `shapes` | `star, dot, cross` | `star`, `dot`, `cross`, `heart`, `snow`, `plus`, `flower`, `bubble`, `butterfly` |
| `density` | `1` | particles per pointer movement (fractions allowed) |
| `size` | `[2, 5]` | size in px, `[min, max]` |
| `lifetime` | `[500, 1100]` | life in ms |
| `speed` | `[12, 55]` | initial speed in px/s |
| `gravity` | `90` | acceleration in px/s² |
| `friction` | `0.86` | drag, 0–1 |
| `burstOnClick` | `true` | explode on click/tap |
| `burstCount` | `14` | particles per click |
| `burstSpread` | `360` | burst radius in px, or `'page'` for the whole viewport |
| `burstDuration` | `1100` | burst life in ms |
| `burstRing` | `true` | particles leave in an even ring instead of random angles |
| `burstShockwave` | `true` | draws the expanding circle |
| `zIndex` | `2147483000` | canvas stacking |
| `respectReducedMotion` | `true` | with reduced motion, only clicks sparkle |
| `cursor` | `false` | `true` or `{ shape, size, color, spin, glow, trail }` |
| `scrollbar` | `false` | `true` or `{ thumb, thumbHover, thumb2, track, trackBorder, width, radius, style, buttons, selector }` |
| `onSpawn` | — | callback per particle (debug) |

Controller: `burst(x?, y?, count?, options?)`, `update(options)`, `start()`, `stop()`, `destroy()`, `burstOn(target, options)`, `particleCount`, `canvas`, `options`.

### Cursor shapes and glow

```ts
createSparkleCursor({
  colors: ['#ff5c8a', '#95ff77', '#5ce1ff'],
  cursor: {
    shape: 'plus',        // star | heart | snow | dot | cross | plus | flower | bubble | butterfly
    size: 7,              // px
    color: '#ff5c8a',     // defaults to colors[0]
    spin: true,           // slow rotation for star/snow/flower
    glow: {
      mode: 'orbit',      // off | soft | neon | pulse | rainbow | aurora | orbit | halo
      color: '#ff5c8a',   // base halo color
      blur: 26,           // px
      colors: ['#ff5c8a', '#95ff77', '#5ce1ff'], // aurora/orbit
      speed: 1.6,         // seconds per pulse/rainbow cycle
    },
  },
});
```

| glow mode | what it does |
|---|---|
| `soft` | plain blur halo (the default) |
| `neon` | large blur plus a white core |
| `pulse` | breathing blur, speed-controlled |
| `rainbow` | hue cycles through the rainbow |
| `aurora` | three colored ghost copies drifting around the shape |
| `orbit` | three little dots orbiting the pointer |
| `halo` | a glowing ring around the shape |
| `off` | no halo (`glow: false` also works) |

### Falling dots (the anabastos.me / Tinkerbell look)

The classic `mouse.js` trick: a plus-shaped cursor that keeps dropping dots — even while the mouse rests.

```ts
createSparkleCursor({
  cursor: {
    shape: 'plus',
    size: 6,
    color: '#6b6f6e',
    glow: false,
    trail: {
      mode: 'fall',          // fall | rise | orbit | fade | off
      rate: 16,              // dots per second
      size: [1, 3],          // [min, max] px
      colors: ['#6b6f6e'],
      speed: [20, 70],       // px/s
      lifetime: [600, 1400], // ms
    },
  },
});
```

`trail: true` is shorthand for `'fall'`. Dots keep spawning on an idle pointer, shrink as they die, and are capped at 240 so nothing melts.

### Click burst that actually reaches the page

```ts
const sparkles = createSparkleCursor({
  burstCount: 24,
  burstSpread: 'page',   // px or 'page'
  burstDuration: 1200,
  burstRing: true,
  burstShockwave: true,
});

// one-off burst with its own settings
sparkles.burst(320, 240, 40, { spread: 900, duration: 1600 });
```

`burstSpread` is the radius the particles travel from the click point; `'page'` derives it from the viewport diagonal. The burst keeps firing after idle time (the loop sleeps without detaching the listeners).

### Themed scrollbar

```ts
createSparkleCursor({
  scrollbar: {
    thumb: '#ff5c8a',
    thumbHover: '#95ff77',
    thumb2: '#ffd1e6',    // gradient / neon second color
    track: '#fff0f6',
    trackBorder: '#ffb3d1',
    width: 12,
    radius: 999,
    style: 'gradient',    // solid | gradient | neon | dotted
    buttons: false,
    selector: 'html',     // any scrollable element
  },
});
```

Firefox honors colors and width; radius, gradients and glow are Chromium/Safari-only.

### Sparkle on any button

`burstOn()` decouples the effect from the cursor: any element (or selector) sparkles when clicked.

```ts
const sparkles = createSparkleCursor();

sparkles.burstOn(document.querySelector('#save'), { count: 20 }); // one button
const off = sparkles.burstOn('button, a', { count: 12, spread: 'page' }); // every button and link
off();                                                            // turn it off
```

Accepts `Element`, array, `NodeList`, `HTMLCollection` or a CSS selector. Keyboard activation (no coordinates) uses the element center; clicks are marked so the global `burstOnClick` does not fire twice.

---

## Ambient animations

```ts
import { createSparkleAmbient } from 'sparklejs';

const ambient = createSparkleAmbient({
  shapes: ['flower'],
  colors: ['#ffb3d1', '#ffd1e0', '#ff8fb0'],
  mode: 'fall',        // fall | rise | drift | swirl
  count: 28,
  speed: [12, 32],     // px/s
  size: [3, 7],        // px
  opacity: 0.8,
  wobble: 20,          // sideways sway in px
});
```

| option | default | what it does |
|---|---|---|
| `mode` | `'rise'` | `rise`, `fall`, `drift` (sideways), `swirl` |
| `shapes` | `star, dot, cross` | any cursor shape |
| `colors` | 5 colors | palette |
| `count` | `28` | particles on screen |
| `speed` | `[8, 26]` | px/s |
| `size` | `[2, 5]` | px |
| `opacity` | `0.55` | 0–1 |
| `wobble` | `14` | sideways sway in px (0 = straight) |
| `zIndex` | `0` | canvas stacking |
| `respectReducedMotion` | `true` | does not animate when the user asked for less motion |

Controller: `start()`, `stop()`, `update(options)`, `destroy()`, `particleCount`.

---

## Retro styling (borders, glow, blinking)

The part of the 90s that was not the cursor: `createRetro()` styles **any** element.

```ts
import { createRetro } from 'sparklejs';

const retro = createRetro();

retro.apply(document.querySelector('.card'), {
  border: { style: 'dotted', width: 6, color: '#ff5c8a', radius: 12 },
  glow: { preset: 'neon', color: '#95ff77', blur: 18 },
  animation: 'blink',
  hover: { glow: true, lift: 4, border: '#ffe96b' },
});

// retro.applyAll('.card')       styles a whole selector
// retro.update({ ... })         repaints everything with new defaults
// retro.destroy()               removes classes, variables and the stylesheet
```

| option | accepts | notes |
|---|---|---|
| `border` | `true`, `'dotted'`, `{ style, width, color, color2, radius }` | `solid`, `dotted`, `dashed`, `double`, `groove`, `ridge`, `inset`, `outset`, `none` |
| `glow` | `true`, `'soft'`, `'neon'`, `'hard'`, `'rainbow'`, `{ preset, color, blur, text }` | use `text: true` to glow the text instead of the box |
| `animation` | `true`, `'blink'`, `'flicker'`, `'pulse'`, `'rainbow'`, `'shake'`, `'bounce'`, `'float'`, `'spin'`, `{ name, duration, delay }` | `blink` is a faithful 1060 ms steps(2) |
| `hover` | `{ glow, border, lift, scale, rainbow, jiggle }` | hover-only classes, no stuck state on touch |

Under the hood it is one shared stylesheet plus CSS custom properties (`--sjs-bc`, `--sjs-gblur`, …), so `update()` is cheap and `destroy()` leaves absolutely nothing behind.

---

## Signs (the marquee, without the `<marquee>`)

```ts
import { createSign } from 'sparklejs';

const sign = createSign({
  text: ['✦ welcome to my site ✦', 'best viewed at 800×600'],
  mode: 'swap',        // 'scroll' | 'swap' | 'spin'
  colors: ['#ffe96b', '#ff5c8a', '#95ff77'],
  border: { style: 'double', width: 3, color: '#ff5c8a' },
  glow: { preset: 'soft', color: '#ff5c8a' },
});

document.body.append(sign.element!);
```

| option | default | what it does |
|---|---|---|
| `text` | — | one line or a list of words |
| `mode` | `'scroll'` | `scroll` (marquee), `swap` (word carousel), `spin` (3D rotation) |
| `speed` | `90` | px/s when scrolling, ms per word when swapping |
| `colors` | 5 colors | one color per word |
| `border` / `glow` | — | same objects used by `createRetro()` |
| `pauseOnHover` | `true` | the marquee stops while the pointer is over it |
| `respectReducedMotion` | `true` | people who asked for less motion get still text |

Methods: `start()`, `stop()`, `setText(text)`, `destroy()`. The duplicated scroll copy is `aria-hidden`, and the wrapper carries an `aria-label` with the full text.

---

## Badges and "under construction"

```ts
import { createBadge, createUnderConstruction } from 'sparklejs';

createBadge({ kind: 'best-viewed' });
createBadge({ kind: 'new', image: 'new.gif', href: 'https://my.site' });
createUnderConstruction({ animation: 'blink' });
```

Kinds: `under-construction`, `best-viewed`, `y2k`, `notepad`, `webring`, `new`, `email`, `guestbook`, `netscape`.

The graphics are **inline SVG data URIs** — no network request, no dead GeoCities URL, no 404 GIF — and the colors are customizable. Pass `image` when you have the original GIF.

---

## WordArt (sparkly SVG letters)

```ts
import { createWordArt } from 'sparklejs';

const art = createWordArt({ text: 'FOGO', effect: 'fire', glow: 18 });
document.body.append(art.element!);

art.download('fogo.svg');       // save the .svg
art.toDataUri();                 // <img src="data:image/svg+xml,...">
art.update({ text: 'FOGO!' });   // re-render
```

You write the word normally — `text: 'FOGO'` — and pick the decorations:

| option | default | what it does |
|---|---|---|
| `text` | — | the word, as plain text |
| `font` | Comic Sans stack | any CSS font family (`WORDART_FONTS` has a list) |
| `size` | `56` | font size and the viewBox scale |
| `fill` | `'candy'` | `candy`, `rainbow`, `fire`, `ice`, `chrome`, `gold`, `neon`, `solid` |
| `effect` | `'none'` | `fire`, `ice`, `glitter`, `neon`, `arc`, `wave`, `pixel`, `shadow`, `outline`, `emboss` |
| `glow` | `10` | 0–40, with `glowColor` |
| `sparkles` | `6` | 0–24 stars around the letters |
| `animation` | `'twinkle'` | `twinkle`, `flicker`, `bob`, `hue`, `none` |
| `background` | `transparent` | optional rect behind the text |

`wordArtSvg(options)` returns the markup without touching the DOM — safe to call on the server or inside a build script.

---

## Counter, playlist

```ts
createHitCounter({ el: document.getElementById('hits'), key: 'my-site' });
// footer: "you are visitor 001337" — localStorage by default

createSpotifyPlaylist({ url: 'https://open.spotify.com/playlist/…', position: 'bottom-left' });
// official embed, no API key, with a toggle bar and destroy()
```

`createHitCounter` accepts `storage: { get, set }` to talk to your own API, `storage: 'none'` for memory only, and `format` for the digits.

---

## Desktop, mobile and old browsers

- **Chrome, Edge, Firefox, Safari** — last two versions, desktop and mobile. No polyfills, no build flags.
- **Phones and tablets** — pointer events cover touch, so taps sparkle and `burstOn()` works. The custom cursor is skipped (there is no pointer to hide), sizes use `px`/`clamp()`, and nothing overflows sideways.
- **Old browsers** — when `PointerEvent` is missing the lib falls back to `mousemove`/`touchmove`. If canvas or CSS animations are missing the effects simply do not run: nothing throws, content stays readable.
- **`prefers-reduced-motion`** — trails, ambient particles and animations stop; clicking still sparkles. WordArt and signs render still.
- **No JavaScript** — badges, signs and WordArt are plain markup and keep showing.
- **SSR** — every factory returns an inert object (`element: null`) instead of touching `document`.

---

## Why it is not another 2005 jQuery snippet

The classic ("Tinkerbell magic sparkle" by mf2fm) creates **120 divs** and moves each one on a `setInterval`. It works, but: 120 DOM nodes, no physics, no respect for `prefers-reduced-motion`, and it drains phone batteries.

Here: **one canvas**, particles with real velocity/gravity/friction, a loop that sleeps without detaching its listeners, a 900-particle ceiling (240 trail dots), `devicePixelRatio` capped at 2.5 — and full cleanup on `destroy()`.

---

## Development

```bash
npm install
npm test         # vitest + jsdom
npm run typecheck
npm run build    # tsup → dist/ (esm + cjs + d.ts)
npm run docs     # serves the docs page from the repo root
```

The docs page (`index.html`, published on GitHub Pages) imports the vendored bundle
`vendor/sparklejs.js`; regenerate it after touching `src/`:

```bash
npx esbuild src/index.ts --bundle --format=esm --minify --outfile=vendor/sparklejs.js
```

More details in [CONTRIBUTING.md](./CONTRIBUTING.md).

---

## License

Sparkle.js is available under the [WTFPL](http://www.wtfpl.net/) license which is how the internet was like in the 90s unless you put a watermark.
