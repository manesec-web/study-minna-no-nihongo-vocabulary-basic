# Development

Setup only: [`spec.md`](spec.md) is the behavior authority; [`architecture.md`](architecture.md) has module wiring; [`data-contract.md`](data-contract.md) has word-list rules; [`serving.md`](serving.md) has serving troubleshooting; [`README.md`](../README.md) is the user-facing overview.

## Requirements and quick start

Node.js `^20.19.0` or `>=22.12.0` (Vite 7 minimum); verified here with v26.13.1. Stack: Vue 3.5, Vite 7, Vitest 3, `unzipit`, `lucide-vue-next`, `opencc-js` (`^1.4.2`), `roughjs` (`^4.6.6`), `phaser` (`3.90.0`, lazy-loaded on `quiz-play`), `fake-indexeddb`, `playwright-core`. The browser check also needs a Chromium binary (`CHROMIUM_PATH`).

```bash
npm install
npm run dev        # http://localhost:5173/study-minna-no-nihongo-vocabulary-basic/
npm run preview    # http://localhost:4173/study-minna-no-nihongo-vocabulary-basic/ (after build)
npm test           # 51 files / 392 tests
npm run build      # writes output/ offline
```

Open the `/study-minna-no-nihongo-vocabulary-basic/` subpath, not the server root (`base` in `vite.config.js`). Dev packs `vol/` into `dict/vol.bin` on the fly.

Do not add `vue-router`, `Pinia`, a CJK webfont, an analytics npm package, or an HTTP client. The stroke-order library `code4fukui/kaki-jun` is vendored under `src/vendor/kaki-jun/` (see `NOTICE.md`); its KanjiVG stroke data is fetched at run time, never bundled. `src/analytics/gtm.js` loads Google Tag Manager / GA4 tags from `src/config/analytics.js` only when IDs are non-empty and the host is not `localhost` / `127.0.0.1`.

## npm scripts

| Script | Role |
|---|---|
| `predev` | `node scripts/write-sha256.mjs --check` |
| `dev` | Vite dev server (serves `dict/vol.bin` via middleware) |
| `prebuild` | `node scripts/write-sha256.mjs --check` |
| `build` | `vite build` → `output/` (includes `output/dict/vol.bin` and separate `phaser` chunk) |
| `preview` | `vite preview` of `output/` |
| `pretest` | `node scripts/write-sha256.mjs --check` |
| `test` | `vitest run` |
| `test:watch` | `vitest` watch mode |

`npm run build` reads `vol/lesson_*.json` from disk and succeeds completely offline. It does not edit `vol/`.

## Project structure

```text
vol/                  50 lesson JSON files + schema.json; read-only source
docs/                 spec, theme, data-contract, architecture, serving, progress,
                      roadmap, changelog, img/ (logo + icons + main.png, study.png)
public/logo/          static logo copy for Pages output
scripts/              write-sha256, validate-drawing, vol-archive, zip, browser-check, tests
src/engine/           registry (dispatch), session, errors, settle
src/commands/         35 command ids, one module per area
src/dict/             hashing, archive (unzipit), boot, library, lessons, ruby,
                      romaji, settings, labels, glyph
src/storage/          idb (study-minna-no-nihongo-vocabulary-basic-dict),
                      localStorage settings.js + theme.js + quiz.js
src/study/            items, shuffle, highlight, toc, results, sentence-sample,
                      whiteboard, window-views, glyph-strokes, quiz/ (24 modes + phaser/)
src/ui/               store, bootstrap, boot-progress, theme.js, theme-root.js,
                      quiz-fx, gestures, scrollbars, motion, paging-window, window
src/vendor/kaki-jun/  vendored stroke-order library (NOTICE.md)
src/analytics/        page-view.js, gtm.js
src/config/           analytics.js (GTM_ID / GA4_ID)
src/main.js           mount, resolve start theme + watch OS, analytics, run bootstrap
src/views/            10 thin screens + games/ (24 game-*.vue boards)
src/components/       SiteHead, BuildFooter, AboutSheet, ThemeToggle, RubyWord,
                      WordWhiteboard, CompletePanel, PageScrollBar, PhaserStage,
                      QuizFxOverlay, KanaPad
src/styles/           app.css (tokenised light/dark blue palettes), quiz-games.css
src/data/             vol-manifest.json
index.html            title, theme-color meta, relative docs/img/ icon links
vite.config.js        base /study-minna-no-nihongo-vocabulary-basic/, outDir output, dict plugin
output/               gitignored build output
```

`.gitignore`:

```text
node_modules/
output/
dist/
vol/.pi/
*.local
.DS_Store
```

## Data model

50 lessons (`lesson_1.json` … `lesson_50.json`), 1,747 entries, 34,940 Japanese–Chinese sentence pairs (20 per entry), 1,747 Rough.js 400×300 memory whiteboard drawings (`drawing`), 461 `kanji: null`, 700 `note`, 1,724 `kanji_note`, every `image` is `null`, and no lesson is empty. Field semantics: [`data-contract.md`](data-contract.md).

When a lesson file is updated by explicit authorization, regenerate and verify the manifest before the next boot:

```bash
node scripts/write-sha256.mjs
node scripts/write-sha256.mjs --check
npm test
npm run build
```

## Architecture highlights

- Three layers: framework-free engine/session → command specs → thin `.vue` views; behavior stays in `.js`.
- Every user action goes through `dispatch(session, id, params)` → `{ ok: true, result }` / `{ ok: false, error }`; 35 ids, 10 screens.
- Dictionary: one verified `dict/vol.bin` ZIP + SHA-256 manifest + `study-minna-no-nihongo-vocabulary-basic-dict` IndexedDB; two-phase boot, one retry.
- Storage: migrated automatically from `words-*` keys (`LEGACY_*` constants) to `study-minna-no-nihongo-vocabulary-basic-*` (see [`architecture.md`](architecture.md) → Storage migration).
- Quiz: 24 tap/drag mini-games + 3×3 `隨機模式` draw, 10–20 word batching, 5-column 50-on `KanaPad`, 10s hint button, Phaser 3 `PhaserStage` & `QuizFxOverlay`.
- Testing: pure Vitest units + injected browser APIs + `scripts/browser-check.mjs`.

## Testing and verification

```bash
npm test                                # 51 files / 392 tests pass
node scripts/write-sha256.mjs --check   # 50-lesson manifest + drawing validation
npm run build                           # output/index.html, assets/, dict/vol.bin
node scripts/browser-check.mjs          # headless Chromium walk-through
```

`npm test` covers engine/commands, hash/boot, settings, `validate-drawing`, whiteboard, ruby, romaji, gesture/scrollbar rules, archive packing, `fake-indexeddb`, a real ZIP round-trip through `unzipit`, quiz setup/engine/24 modes/KanaPad/Phaser palette & 24-mode SSR, analytics, and colour-literal scanning. `browser-check.mjs` starts `vite preview` itself and needs Chromium: `PORT` (default `5199`), `CHROMIUM_PATH` (default `/home/mane/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome`), `SHOT_DIR`, `--screenshots`. Verified build: `output/index.html`, separate `phaser` chunk in `output/assets/`, `output/dict/vol.bin` (50 entries, 1,294 KB zip from 12,115 KB raw, `application/octet-stream`). If Chromium is missing, say so; do not claim the browser pass.

## Local serving and deployment

`crypto.subtle` (SHA-256) and IndexedDB need a secure origin; use `npm run dev` or `npm run preview` on localhost, or mount `output/` at the Pages subpath. A LAN IP or `file://` stops boot: [`serving.md`](serving.md).

`base = '/study-minna-no-nihongo-vocabulary-basic/'` in `vite.config.js` (matching `SITE_BASE` in `scripts/browser-check.mjs`); publish the contents of `output/` to the root of the GitHub Pages branch, which adds the subpath and serves HTTPS. Planned URL: <https://manesec-web.github.io/study-minna-no-nihongo-vocabulary-basic/>.

## Browser support

Verified on headless Chromium. The site uses IndexedDB, Web Crypto, `<ruby>`, CSS sticky positioning, Canvas (`Phaser.CANVAS`), and `prefers-reduced-motion` — available in modern Chrome/Edge/Safari/Firefox, with Chromium exercised automatically in CI/local checks.
