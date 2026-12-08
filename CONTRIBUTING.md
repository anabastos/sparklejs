# Contributing to sparkle.js ✦

Thanks for being here. This is a tiny library with a big opinion: **the 90s web was fun, but it does not have to be janky**. Every effect should be small, disposable and respectful of the person using the site.

You do not need permission to open an issue or a pull request. Ideas, bug reports, a typo in the docs, a new 88×31 badge — all welcome.

---

## Ways to help

- **Report a bug** — browser, OS, what you expected, what happened. A screenshot or a code snippet helps a lot.
- **Suggest an effect** — "I want a `<blink>` that does not hurt" is a valid feature request. Describe the feeling, not the API.
- **Fix the docs** — the playground at `index.html` is the documentation; if something is unclear there, it is a bug.
- **Send a PR** — see the checklist below.

---

## Setup

Requires **Node 22+**.

```bash
git clone https://github.com/anabastos/sparklejs.git
cd sparklejs
npm install
```

| command | what it does |
|---|---|
| `npm test` | vitest + jsdom suite |
| `npm run test:watch` | tests in watch mode |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | `tsup` → `dist/` (ESM + CJS + `.d.ts`) |
| `npm run docs` | serves the docs page (static server on the repo root) |

There is no lint step configured; match the surrounding code and keep it readable.

---

## Project layout

```
src/
  index.ts        public exports (values + types)
  types.ts        shared types for the cursor API
  options.ts      defaults and option sanitizing
  shapes.ts       canvas drawing for every sparkle shape (shared)
  core.ts         createSparkleCursor: canvas, particles, cursor, trail, burst
  ambient.ts      createSparkleAmbient: floating particles
  retro.ts        createRetro: borders, glow, animations, hover
  sign.ts         createSign: marquee / word carousel / spin
  badges.ts       createBadge / createUnderConstruction (inline SVG)
  wordart.ts      createWordArt / wordArtSvg (inline SVG lettering)
  counter.ts      createHitCounter
  playlist.ts     createSpotifyPlaylist
  react.tsx       React component + hook
index.html        the docs + playground (GitHub Pages)
vendor/           minified bundle used by the docs page
```

Each effect is one module exporting a **factory** that returns a **controller** with `update()`, `destroy()` and (when it makes sense) `start()`/`stop()`.

---

## The rules that matter

1. **Zero runtime dependencies.** Stdlib, DOM and CSS only. Dev dependencies are fine.
2. **Options are objects with defaults.** Merge, then sanitize (`clamp`, `pair`, fallbacks) before using them. Never trust a number that came from the page.
3. **Everything is disposable.** If you add a class, a CSS variable, a `<style>`, a canvas, a listener or an interval, `destroy()` has to remove it. New tests must prove that.
4. **SSR-safe.** No `document` access at import time or before a factory is called. Without a DOM, return an inert controller (`element: null`, no-op methods) instead of throwing.
5. **Respect `prefers-reduced-motion`.** Movement stops; the static version still looks right.
6. **Phones are not an afterthought.** Test at 390 px width. Nothing may overflow horizontally, and touch must trigger the same effects as a mouse click.
7. **Accessibility is part of the effect.** Decorative copies get `aria-hidden`; visual elements get an `aria-label` with the real text; blinking is never the only way to read something.
8. **English in code and docs.** Comments, JSDoc, test titles and the docs page are English.

---

## Tests

We use **vitest + jsdom**. Before opening a PR:

```bash
npm test
npm run typecheck
```

What a good test covers, depending on what you touched:

- defaults and sanitizing (`density: -5` becomes `0`, `size: [9, 2]` becomes `[2, 9]`);
- lifecycle: `start`/`stop`/`destroy`, and that `destroy()` cleans the DOM and the `<style>` it injected;
- `update()` changing behaviour on the fly;
- DOM output for the SVG modules (gradients, `textPath`, flames, badge `src`, `alt`);
- SSR: factories do not throw without `document`.

Run the suite against `src/`, not the vendored bundle.

---

## Docs and the playground

`index.html` is both the documentation and the demo. It imports `./vendor/sparklejs.js`, which is a **build artifact**:

```bash
npx esbuild src/index.ts --bundle --format=esm --minify --outfile=vendor/sparklejs.js
```

If you change anything in `src/`, regenerate the bundle before opening the PR — otherwise the published page keeps running the old code and it looks like your fix did nothing.

Also bump the cache-busting query on the import in `index.html` (`./vendor/sparklejs.js?v=1.1.0`) whenever the bundle changes. GitHub Pages serves assets with a 10 minute `max-age`, and the markup is not cached for the same time: without the query, visitors can get the new HTML paired with the old bundle, and the page breaks until the cache expires.

When you add a public feature, the PR should also add:

- a section (or a playground control) in `index.html`, with a copy-paste code snippet;
- a row in the options table (README **and** docs page);
- the export in `src/index.ts` (value **and** type).

The published site serves the `master` branch, so nothing appears live until the PR is merged.

### Manual check before you push

1. `npm run docs` and open the page.
2. Move the mouse, click a few buttons, toggle the extras.
3. Change every control in the playground related to your feature.
4. Resize to a phone width (~390 px) and repeat.
5. Check the console: no errors, no warnings you introduced.
6. If you can, open it in a second browser (Firefox or Safari) — CSS filters and `background-clip` are the usual suspects.

Attach a screenshot or a short screen recording to the PR; it makes review much faster.

---

## Commits and branches

Use short conventional commits, in English:

```
feat(retro): dotted borders, glow presets and hover effects
fix(sign): keep the marquee running after setText()
docs(readme): document createWordArt effects
test(badges): cover the custom image override
```

Branch names: `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `chore/<topic>`.

Keep unrelated changes out of the same PR — one idea per pull request.

---

## Pull requests

1. Fork (or branch, if you have access) — **never push directly to `master`**.
2. Make the change, add tests, update docs and regenerate `vendor/sparklejs.js`.
3. Run `npm test` and `npm run typecheck` locally.
4. Open the PR with:
   - **what** changed and **why**;
   - **how** you tested it (commands, browsers, viewport sizes, screenshots);
   - any trade-off or follow-up you deliberately left out.
5. Small PRs get reviewed faster. If the change is big, open an issue first so we can agree on the shape.

The maintainer merges and handles deployment.

---

## Releasing

Only the maintainer publishes:

```bash
npm version <patch|minor|major>
npm run test && npm run build
npm publish
git push --follow-tags
```

Do not bump the version or run `npm publish` from a pull request.

---

## License

By contributing you agree that your work is released under the **WTFPL**, like the rest of the project.
