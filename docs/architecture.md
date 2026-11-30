# Architecture

Updated for current state (post-T9, the 2026-11-25/27 follow-ups, the 2026-11-28 Phaser 3 overhaul, the 2026-11-29 quiz UX / home portal / Analytics update, and the 2026-11-30 Rough.js memory whiteboard & `不顯示動畫` word setting). Wiring only: [`spec.md`](spec.md) is the behavior authority; [`data-contract.md`](data-contract.md) defines the word files; [`theme.md`](theme.md) defines colour tokens; dated revisions live in [`changelog.md`](changelog.md) / [`roadmap.md`](roadmap.md). `vol/` is committed and read-only.

## Shape of the app

One static Vue 3.5 SPA built with Vite 7 (Vitest 3). No router, no backend, no MCP, no model call. Runtime fetches same-origin `dict/vol.bin` once on boot (50 lesson files from `vol/`) and lazy-loads `phaser` only when entering `quiz-play`. Google Tag Manager and GA4 tags are wired in `src/analytics/` using `src/config/analytics.js`, and automatically skipped on `localhost` / `127.0.0.1`.

Three layers:

- `src/engine/` — framework-free command registry (`dispatch`) and plain session (`createSession`).
- `src/commands/` — one module per area, each exporting `specs()`.
- `src/views/` and `src/components/` — thin Vue. A `.vue` file holds template and style only. It calls `store.send(id, params)` and renders state without owning grading, selection, or boot rules.

Scale: 10 screens, 2 study modes (`words`, `card`) + standalone `quiz` / `quiz-play` (24 concrete modes + 3×3 `隨機模式`), 35 command ids, 50 lessons, 1,747 entries, 34,940 example sentences, 1,747 Rough.js 400×300 memory whiteboards.

## Runtime wiring

`src/main.js` resolves the initial theme, builds the library (injected IndexedDB store + committed manifest), settings storage, theme storage, and quiz setup storage, registers `allSpecs(...)` in the singleton registry, attaches the overscroll touch guard, loads GTM/GA4 (when non-empty and not on localhost), watches `session.screen` for `page_view` tracking, mounts Vue, and runs `bootstrap(store)`.

`src/ui/bootstrap.js` awaits `app.boot`, loads the saved settings and verified library, and enters `home`; retry dispatches `app.boot` again. `boot.running` blocks a concurrent boot. On failure `bootstrap` leaves `boot.error` set and `LoadingView.vue` keeps the logo and retry control available.

`src/ui/theme-root.js` paints `:root[data-theme]` from `session.theme.value` and watches OS `prefers-color-scheme` changes only while `source === 'system'`. A `theme.toggle` sets `source: 'user'` and stops the OS watcher from changing it.

## Command contract

A spec is `{ id, params, enabled?, run }`. `run` mutates the session in place; `app.boot` is async. `dispatch(session, id, params)` returns `{ ok: true, result }` or `{ ok: false, error: { code, message, ...details } }` (a Promise of that envelope for async commands).

Unknown id → `unknown-command`. Bad params → `invalid-params` or `missing-param`. `enabled === false` → `command-disabled` and `run` is not called. A thrown error → `command-failed`, unless it is a `CommandError` (`src/engine/errors.js`) with a string `code`. Bad params, an empty library, and a hash mismatch never escape as uncaught exceptions.

Command-level codes: `boot-failed`, `library-missing`, `library-invalid`, `lesson-empty`, `invalid-settings`, `no-items`, `invalid-index`.

| Group | ids |
|---|---|
| Boot / navigation | `app.boot`, `nav.go` |
| Lessons / settings / theme | `lessons.toggle`, `lessons.selectAll`, `settings.patch`, `theme.toggle` |
| Study run | `study.start`, `study.finish` |
| Word reader & directory | `word.next`, `word.prev`, `word.goto`, `word.replayDrawing` |
| Flashcards | `card.flip`, `card.next`, `card.prev` |
| 字形對照 detail | `glyph.open`, `glyph.play` |
| Quiz setup | `quiz.toggleLesson`, `quiz.selectAll`, `quiz.setCount`, `quiz.toggleMode`, `quiz.toggleRandom`, `quiz.setLives`, `quiz.setTime`, `quiz.start` |
| Quiz play | `quiz.tap`, `quiz.choose`, `quiz.act`, `quiz.confirm`, `quiz.next`, `quiz.resolve`, `quiz.timeout`, `quiz.hintReady`, `quiz.hint`, `quiz.nextRound` |

Screens: `loading`, `home`, `picker`, `reader`, `toc`, `glyph`, `card`, `quiz`, `quiz-play`, `settings`. `nav.go` with `screen: 'quiz'` opens setup without modifying `mode` or `items`; `quiz.start` transitions to `quiz-play`.

## Session

`createSession()` (`src/engine/session.js`) returns plain data:

- `screen` — starts at `loading`
- `mode` — `'words'` or `'card'`, or `null` on `home`, `loading`, `quiz`, and `quiz-play`
- `settings` — `{ words: { lessons, showReading, showExamples, hideAnimation }, card: { lessons, direction, showReading, showStartReading, showHiraganaOnly } }`
- `items` — frozen `{ lesson, index }` run, or `[]`
- `index` — current 0-based position in `items`
- `flipped` — boolean (card face/back)
- `finished` — boolean (card completion only)
- `boot` — `{ checked, total, done, error, running, download: { loaded, total } }`
- `theme` — `{ value: 'light' | 'dark', source: 'system' | 'user' }`
- `tocQuery` — string, transient directory filter, discarded on leaving `toc`
- `runSeed` — unsigned 32-bit integer drawn in `study.start`, seeds the reader's 5-sentence sample
- `drawingPlayCount` — number, bumped by `word.replayDrawing` and reset to `0` on `study.start`, `word.next`, `word.prev`, and `word.goto`
- `glyph` — `null`, or `{ lesson, index, detailIndex, zh, jp, note, simplified, hasTraditional }`
- `glyphPlayCount` — number, bumped by `glyph.play` to replay both stroke panels
- `quiz` — setup (`lessons`, `count`, `modes`, `random`, `lives`, `time`) plus `quiz.run` (`null` until `quiz.start`)

`src/dict/library.js` holds the verified lesson entries in memory and is injected into commands; the session never stores full word bodies. Commands own transitions, and derived view models live in `src/study/window-views.js`.

## Storage migration

The storage keys were renamed from the earlier `words-*` names to collision-free names under Chrome's 64-ASCII-byte IndexedDB cap (`study-minna-no-nihongo-vocabulary-basic` is 39 bytes). Adapters migrate once and export legacy names as `LEGACY_*` constants (`LEGACY_SETTINGS_KEY`, `LEGACY_THEME_KEY`, `LEGACY_IDB_NAME`):

| Old | New |
|---|---|
| `words-settings` | `study-minna-no-nihongo-vocabulary-basic-settings` (48) |
| `words-theme` | `study-minna-no-nihongo-vocabulary-basic-theme` (45) |
| `words-dict` (IndexedDB, store `lists`) | `study-minna-no-nihongo-vocabulary-basic-dict` (44) |

- **localStorage (`src/storage/settings.js`, `src/storage/theme.js`)**: on `load()`, if the new key is missing and the legacy key exists, copy the legacy value to the new key and remove the old key. If both exist, keep the new value and drop the old key. `save()` writes only the new key and then tries to delete any leftover legacy key. Thrown storage calls leave the legacy key intact.
- **IndexedDB (`src/storage/idb.js`)**: on first `open()`, if `words-dict` exists, copy every record from `lists` into the new database when the new store is empty; keep existing data if non-empty; delete `words-dict` after a successful copy (or when empty). If the copy fails while the new store is empty, leave `words-dict` for a later retry. Test databases with custom names do not auto-migrate.

## File map

```text
vol/                           50 lesson JSON files + schema.json (read-only source)
vol/.pi/                       gitignored tool state, never packed
docs/                          spec.md, theme.md, data-contract.md, architecture.md,
                               development.md, serving.md, roadmap.md, progress.md,
                               changelog.md, img/ (logo assets + main.png, study.png)
public/logo/                   static logo asset copy for Pages output
scripts/                       write-sha256.mjs, validate-drawing.mjs, vol-archive.mjs,
                               zip.mjs, browser-check.mjs, *.test.js
src/main.js                    entry: theme, store, analytics, scroll guard, mount, boot
src/App.vue                    screen switch + shared shell
src/engine/                    registry.js (dispatch), errors.js, session.js, settle.js
src/commands/                  index.js + boot, nav, lessons, settings, study, theme,
                               word, card, glyph, quiz
src/dict/                      hash, archive (unzipit), boot, library, lessons, ruby,
                               romaji, settings, labels, glyph
src/storage/                   idb.js, settings.js, theme.js, quiz.js
src/study/                     items.js, shuffle.js, highlight.js, toc.js, results.js,
                               sentence-sample.js, whiteboard.js, window-views.js,
                               glyph-strokes.js
src/study/quiz/                modes.js, setup.js, faces.js, engine.js, eligibility.js,
                               draw-animation.js, cell-font.js, connect-path.js,
                               swipe-gesture.js, memory-deal.js, progress.js, kana-pad.js,
                               hint.js, direction-input.js, respawn-timer.js,
                               visibility-interval.js
src/study/quiz/games/          shared.js, index.js, game-*.js (15 per-game state machines)
src/study/quiz/phaser/         loader.js, host.js, palette.js, base.js, fx-stage.js, fx-api.js,
                               scenes/{Boss,Falling,Whack,Snake,Sushi,Hangman,Mahjong}Scene.js
src/ui/                        store, bootstrap, boot-progress, theme, theme-root, quiz-fx,
                               swipe, drag, motion, window, paging-window, page-scrollbar,
                               scrollbar, scroll-guard
src/views/                     10 thin screens + games/ (24 game-*.vue boards)
src/components/                SiteHead, ThemeToggle, BuildFooter, AboutSheet, RubyWord,
                               WordWhiteboard, CompletePanel, PageScrollBar, PhaserStage,
                               QuizFxOverlay, KanaPad
src/vendor/kaki-jun/           vendored stroke-order library (NOTICE.md)
src/styles/app.css             design tokens (light + dark), layout, motion, breakpoints
src/styles/quiz-games.css      game board styles (var() tokens only)
src/data/vol-manifest.json     50 lesson SHA-256 records, generated, committed
src/config/analytics.js        GTM_ID / GA4_ID ('' disables)
src/analytics/                 page-view.js (pure rules), gtm.js (adapter, skips localhost)
index.html                     title 大家の單詞, theme-color #0d2a52, relative docs/img/ icons
vite.config.js                 base /study-minna-no-nihongo-vocabulary-basic/, outDir output
output/                        gitignored build output (index.html, assets/, dict/vol.bin)
```

## Dictionary delivery

- **Manifest**: `scripts/write-sha256.mjs` hashes the raw bytes of `vol/lesson_1.json` … `vol/lesson_50.json`, validates every entry (including `validate-drawing.mjs`), and writes `src/data/vol-manifest.json`. `predev`, `pretest`, and `prebuild` run `--check`.
- **Archive**: `scripts/vol-archive.mjs` packs the 50 lesson JSONs (no `schema.json`) into `dict/vol.bin`, a deterministic deflate ZIP served as `application/octet-stream`. Vite middleware serves it in dev and writes `output/dict/vol.bin` on build.
- **Boot (`src/dict/boot.js`)**: verifies cached entries in IndexedDB `study-minna-no-nihongo-vocabulary-basic-dict` (`lists`), downloads `dict/vol.bin` once if any lesson is missing/corrupt (with one retry), verifies hashes via `unzipit`, and writes valid entries.
- **Progress (`src/ui/boot-progress.js`)**: maps cache verification, streamed `Content-Length` bytes, and extraction verification to a non-decreasing fraction.

## Word reader whiteboard & settings

- `src/dict/settings.js` defines the pure schema (`words` + `card`), normalizes unknown/legacy keys, and rejects unknown patch fields via `validatePatch`.
- `WordWhiteboard.vue` + `src/study/whiteboard.js` render each entry's `drawing[0].steps` via `roughjs` into a 400×300 SVG mapped purely to `--board-*` CSS custom properties. Under `prefers-reduced-motion: reduce` (or on inactive paging slots), all strokes render immediately without step timers.
- When `words.hideAnimation` (`不顯示動畫`, default `false`) is `true`, `readerEntries` returns `drawing: []` so `ReaderView.vue` omits `<WordWhiteboard>`, and `word.replayDrawing` is disabled.

## 字形對照 details

`src/dict/glyph.js` maps a `kanji_note.details[]` pair into `簡 | 繁 | 日` (`opencc-js` `t2cn`, `{ from: 'tw', to: 'cn' }`). `src/commands/glyph.js` exposes `glyph.open` and `glyph.play`. `src/study/glyph-strokes.js` loads KanjiVG vectors at run time through vendored `src/vendor/kaki-jun/`, recolours strokes to `--ink` / `--muted`, and returns `null` when unavailable so the panel renders `無筆順資料`.

## Directory search

`src/dict/romaji.js` converts Latin Hepburn queries (including macrons and small `っ`) to kana. `src/study/toc.js` filters the frozen run by `kanji` substring, `japanese` substring, or lesson number, and `TocView.vue` highlights matched slices in `var(--error)`.

## Quiz & Phaser 3 presentation layer

`src/study/quiz/modes.js` defines the 24 concrete mode ids and labels; `src/study/quiz/setup.js` normalizes persisted setups under `study-minna-no-nihongo-vocabulary-basic-quiz`; `src/study/quiz/eligibility.js` disables ineligible modes for the chosen lessons; `src/study/quiz/engine.js` + `src/study/quiz/games/game-*.js` implement the round state machines (`10–20` word `partitionBatches`, deduplicated `recordMistakes`, `wrongIndices` instant retry across all 7 multiple-choice modes); `src/study/quiz/hint.js` computes `round.hint` and `round.hintEffect` for the 10s hint button; `src/study/quiz/kana-pad.js` + `KanaPad.vue` drive the 5-column 50-on input pad.

All Phaser code lives under `src/study/quiz/phaser/` and is purely presentational:

- **Lazy loading**: `loader.js` dynamically imports `phaser` only when `canUsePhaser()` is true; `vite.config.js` isolates `node_modules/phaser` into a dedicated `phaser` chunk.
- **Canvas host (`host.js`)**: mounts `Phaser.CANVAS` with `ResizeObserver`, disables Phaser audio/input so Vue DOM owns accessible CJK text and tap targets, and tears down cleanly on unmount.
- **CSS-token palette bridge (`palette.js`)**: parses `--ink`, `--accent`, `--game-*`, and `--mahjong-*` from `getComputedStyle(document.documentElement)` so zero colour literals live outside `app.css`.
- **Global FX & 7 dedicated stages**: `QuizFxOverlay.vue` + `fx-stage.js` + `fx-api.js` render particle bursts, floating score/combo popups, lightning arcs, miss sparks, hint beacons, and confetti; `<PhaserStage>` mounts `BossScene`, `FallingScene`, `WhackScene`, `SnakeScene`, `SushiScene`, `HangmanScene`, and `MahjongScene`.

## Analytics

| Layer | Responsibility |
|---|---|
| Config | `src/config/analytics.js`: `GTM_ID` (`GTM-TWMLJCSK`) and `GA4_ID` (`G-JS25JWJVT2`); `''` disables |
| Pure rules | `src/analytics/page-view.js`: `GTM-`/`G-` validation, `localhost`/`127.0.0.1` check, screen titles, `#/<screen>` location, payload |
| Adapter | `src/analytics/gtm.js`: skips localhost; loads `gtm.js` and `gtag.js` (`send_page_view: false`) once; emits `page_view` |
| Entry | `src/main.js`: reads config once, loads tags, watches `session.screen` |

## Testing & Build

- `npm test` (`pretest` runs `write-sha256.mjs --check`): runs Vitest 3 across 51 test files / 392 tests (engine/commands, settings schema + storage migration, IndexedDB + `fake-indexeddb`, `unzipit` archive round-trip, `validate-drawing`, ruby/romaji/labels/glyph, window views, whiteboard, quiz setup/engine/24 games/KanaPad/Phaser palette & 24-mode SSR, analytics, and `color-literal.test.js`).
- `npm run build` (`prebuild` runs `write-sha256.mjs --check`): offline Vite build emitting `output/index.html`, `output/assets/` (incl. separate `phaser` chunk), and `output/dict/vol.bin` (50 entries, 1,294 KB zip).
- `node scripts/browser-check.mjs`: headless Chromium walk-through against `vite preview` (`PORT` default `5199`, `CHROMIUM_PATH`, `SHOT_DIR`, `--screenshots`).
