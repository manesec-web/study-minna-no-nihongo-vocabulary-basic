# AGENTS.md — execution plan

**Product:** static Vue 3 site for memorizing Japanese vocabulary (`大家の單詞`); source in `src/`, build output `output/`, published via GitHub Pages at https://manesec-web.github.io/study-minna-no-nihongo-vocabulary-basic/ . **Behavior authority:** `docs/spec.md` — read its matching section before building a piece. If the spec does not cover a product behavior, stop and ask. Do not invent a rule. **Colour authority:** `docs/theme.md`. **Word files:** `docs/data-contract.md`. This file is the authoritative how-to-work contract.

## How to work

1. Do one task from the task list at a time. Finish its checks before the next task.
2. The view is thin: `.vue` files hold template and style only; behavior lives in `.js`. A Vue file calls commands and renders state.
3. Every user-visible action is a command with `id`, `params`, `enabled`, `run`. The view and the tests call the same `dispatch(session, id, params)`; when `enabled` is false, `dispatch` returns `error` and does not call `run`.
4. A command returns `{ ok: true, result }` or `{ ok: false, error }`. Bad params, empty data, and a hash mismatch return `error`; this path must not throw an uncaught exception.
5. Leave the JSON in `vol/` unchanged (`vol/lesson_1.json` … `vol/lesson_50.json`, plus `vol/schema.json`; `vol/.pi/` is tool state and never read by the app). **Authorized exception (2026-11-30):** generated `"drawing"` (1-element array of 400×300 Rough.js memory whiteboard records) on all 1,747 entries and regenerated `src/data/vol-manifest.json`. Do **not** edit `vol/` outside an explicit user request.
6. Do not add MCP, a backend, or a model call inside the site. The only third-party runtime scripts are the Google Tag Manager container and the GA4 measurement tag (`src/analytics/gtm.js`, IDs in `src/config/analytics.js`, skipped automatically on `localhost` / `127.0.0.1`); setting either ID to `''` disables it, and do not add another third-party script without a spec entry.
7. Do not add a text `<input>` or kana typing keyboard to the quiz — the quiz is tap-driven (including the shared 5-column 50-on `KanaPad` and 24 interactive mini-game modes). Do not add audio recording/playback outside `docs/spec.md` → Voice audio in the reader without a spec update.
8. When you finish a task, update `docs/progress.md`, `docs/roadmap.md`, and `docs/changelog.md`. Say which commands you ran and which checks you could not run.

## History (delivered; not pending work)

T1–T9 are complete, along with all post-T9 follow-ups:

- **2026-12-04 (reader TTS pronunciation):** added tappable word and Japanese sentence buttons (`.audio-tap`, matching `/project/game-japanese-katsuyou-basic` button/hover/playing/downloading/toast styles) in `ReaderView.vue`, backed by the browser Web Speech API (`src/dict/audio-player.js`) behind a swappable `{ play, stop }` interface (`audio.play` / `audio.stop` in `src/commands/audio.js`, `src/study/reader-audio.js`, `session.audio`) ready for future recorded audio replacement.
- **2026-11-30 (home holiday 400×300 abstract whiteboards):** added 18 borderless, transparent 400×300 Rough.js abstract holiday drawings (`src/study/holiday-drawings.js`, `src/study/holidays.js`, slower `680ms`/`920ms` reveal, zero `text` primitives) shown automatically on matching holiday dates between the home head and buttons, plus `holiday.preview` / `holiday.replay` (`src/commands/holiday.js`); the temporary top-right `Sparkles` preview sheet was removed on 2026-12-01 and the `Grip` portal link restored.
- **2026-11-30 (quiz polish — whack/pairs/accuracy):** reset `打地鼠` remaining timer on correct hit (`initialSeconds`); fixed `翻卡配對` to 6 rows × 4 columns (24 cards / `PAIRS_PAIRS = 12`) with collective 3s peek on `quiz.hint`; and added round-end + final settlement `正確率 <N>%` and 11-tier score emojis (`ACCURACY_EMOJIS`, `accuracyPercent`, `pickAccuracyEmoji`, `recordAttempt`).
- **2026-11-30 (quiz UX polish — swipe/sushi/falling/streak/memory):** fixed `極速是非` to highlight only the chosen `❌`/`⭕` button on correct judgement; kept `迴轉壽司` 4×4 kana pad stable until the plate advances; upgraded `隕石防禦` to multi-meteor simultaneous waves (`MAX_ACTIVE = 3`) with a 3×3 (9-cannon) grid (`FallingScene.js` multi-rock tracking); added 3s actionable `連擊` decay (`STREAK_DECAY_MS` + `quiz.expireStreak`); and reworked `記憶順序` card dealing (`memory-deal.js`, `game-memory.vue`, `quiz-games.css`) with decoupled GPU flight + flip animations over stationary slots and a fixed-height `.memory-dock`.
- **2026-11-30 (word settings `不顯示動畫`):** added `words.hideAnimation` (default `false`, persisted in `study-minna-no-nihongo-vocabulary-basic-settings`) to hide `WordWhiteboard` in `ReaderView` and disable `word.replayDrawing`; updated docs and `README.md` with `docs/img/main.png` and `docs/img/study.png`.
- **2026-11-30 (Rough.js memory whiteboards):** generated and validated 400×300 Rough.js memory drawings for all 1,747 entries across `vol/`, added `scripts/validate-drawing.mjs`, `WordWhiteboard.vue`, `src/study/whiteboard.js`, `word.replayDrawing`, and light/dark `--board-*` CSS tokens.
- **2026-11-29 (home portal + analytics config + quiz polish):** added the top-right `Grip` portal `<a href="/">` link on `HomeView`, configured `GTM_ID` / `GA4_ID` in `src/config/analytics.js` with `localhost` skip, added 10–20 word round batching (`partitionBatches`), top-bar `<mode> <N>%`, top-right 10s `BadgeQuestionMark` hint button, `剩X回合` / `生命` / `分數` / `連擊` HUD, deduplicated mistake settlement (`測驗結算`), 5-column 50-on `KanaPad`, and instant-retry `✗` disabled choices across all 7 multiple-choice modes.
- **2026-11-28 (Phaser 3 game overhaul):** lazy-loaded `phaser@3.90.0` (`phaser` Vite chunk), added `QuizFxOverlay` global FX layer, 7 dedicated `PhaserStage` scenes (`BossScene`, `FallingScene`, `WhackScene`, `SnakeScene`, `SushiScene`, `HangmanScene`, `MahjongScene`), runtime CSS-token palette bridge (`--game-*` / `--mahjong-*`), and `記憶順序` deal flight + 3s hold + sequential flip-down.
- **2026-11-25 – 2026-11-27:** clickable `字形對照` detail page (`簡 | 繁 | 日` via `opencc-js` + stroke-order animation via vendored `code4fukui/kaki-jun`), home three-line head with subtitle-row theme toggle, `words-*` → `study-minna-no-nihongo-vocabulary-basic-*` storage migration, card `只顯示平假名`, reader 5-sentence sampling, and the 24-mode quiz engine + `RANDOM` 3×3 draw reveal.

## Layout (compact)

```text
vol/                      50 lesson_1..50.json + schema.json; dictionary source, DO NOT EDIT
docs/                     spec.md (authority), theme.md, data-contract.md, architecture.md,
                          development.md, serving.md, roadmap.md, progress.md, changelog.md, img/
public/logo/              static logo copy for Pages output
scripts/                  write-sha256.mjs (--check + drawing validation), validate-drawing.mjs,
                          zip.mjs, vol-archive.mjs, browser-check.mjs, *.test.js
src/main.js               boot → settings/theme/analytics → Vue mount
src/App.vue               screen switch + shared shell
src/engine/               registry.js (dispatch), session.js, errors.js, settle.js
src/commands/*.js         one specs() file per area (40 command ids)
src/dict/                 hash, archive (unzipit), boot, library, ruby, romaji, settings, labels, glyph, audio-player
src/study/                items, shuffle, highlight, toc, results, sentence-sample, whiteboard,
                          holidays, holiday-drawings, window-views, glyph-strokes, reader-audio, quiz/ (24 modes, kana-pad, hint, phaser/)
src/analytics/            page-view.js (pure rules), gtm.js (GTM + gtag.js adapters, skips localhost)
src/config/analytics.js   GTM_ID / GA4_ID — edit here to change Analytics IDs ('' disables)
src/data/                 vol-manifest.json (50 lessons, generated, committed)
src/storage/              idb.js, settings.js, theme.js, quiz.js
src/ui/                   store, bootstrap, boot-progress, theme, theme-root, quiz-fx,
                          gestures, scrollbars, motion, paging-window, window
src/vendor/kaki-jun/      vendored stroke-order library (NOTICE.md)
src/views/                10 thin screens + games/ (24 game-*.vue boards)
src/components/           SiteHead, ThemeToggle, BuildFooter, AboutSheet, RubyWord,
                          WordWhiteboard, CompletePanel, PageScrollBar,
                          PhaserStage, QuizFxOverlay, KanaPad
src/styles/               app.css (blue light/dark tokens + shared layout), quiz-games.css
index.html                title 大家の單詞, theme-color #0d2a52, relative docs/img/ icon links
vite.config.js            outDir output, base /study-minna-no-nihongo-vocabulary-basic/, dict plugin
output/                   build output, NOT committed; output/dict/vol.bin + phaser chunk
```

## Commands (40 ids; all via `dispatch`)

| id | Effect |
|---|---|
| `app.boot` | Hash IndexedDB lessons against manifest (`total = 50`); fetch `dict/vol.bin` once (one retry), verify and store matches; set `boot.error` on failure |
| `nav.go` | `params.screen`, optional `params.mode` |
| `lessons.toggle` / `lessons.selectAll` | Toggle one lesson (empty lesson → `lesson-empty`); clear when all non-empty lessons selected, else select all non-empty lessons, per mode |
| `settings.patch` | Merge validated `words` or `card` fields; any unknown key rejects the whole patch with `invalid-settings` |
| `study.start` / `study.finish` | Build frozen `{ lesson, index }` run (reader ordered, card shuffled once) and open `reader`/`card`; finish opens card completion |
| `theme.toggle` | Flip light/dark theme, set `source: 'user'`, persist to `study-minna-no-nihongo-vocabulary-basic-theme` |
| `word.next` / `word.prev` | Move inside reader list, clamped, resetting `drawingPlayCount` |
| `word.goto` | Jump from `toc` to `params.index` in reader (`invalid-index` out of range) |
| `word.replayDrawing` | Increment `drawingPlayCount` to replay `WordWhiteboard` (disabled when `words.hideAnimation` is on) |
| `card.flip` / `card.next` / `card.prev` | Flip current card; move inside card list and reset new card face-up |
| `glyph.open` / `glyph.play` | Open `glyph` detail screen for `params.detailIndex`; bump `glyphPlayCount` to replay stroke animations |
| `quiz.toggleLesson` / `quiz.selectAll` | Edit quiz setup lesson selection (empty lesson → `lesson-empty`) |
| `quiz.setCount` / `quiz.setLives` / `quiz.setTime` | Set validated quiz setup count (`all`/`100`/`50`/`30`/`10`), lives, or timer |
| `quiz.toggleMode` / `quiz.toggleRandom` | Toggle a concrete quiz mode or `隨機模式` in setup |
| `quiz.start` | Shuffle and partition selected words into 10–20 word batches, initialize `quiz.run`, and open `quiz-play` |
| `quiz.tap` / `quiz.choose` / `quiz.act` | Drive 3×3 draw card picks, choice selections, and per-game tap/pad/gesture/tick actions |
| `quiz.confirm` / `quiz.next` / `quiz.resolve` | Acknowledge reveal, advance question/memory phase, or resolve held animations (`pairs`/`match3`/`connect`) |
| `quiz.timeout` / `quiz.nextRound` | Handle countdown expiration and advance to the next batch/draw |
| `quiz.hintReady` / `quiz.hint` | Mark 10s hint button available while actionable and apply one-shot `round.hintEffect` |
| `quiz.expireStreak` | Clear `round.streak` (and `match3` combo) after 3s of actionable inactivity |
| `holiday.preview` / `holiday.replay` | Set/clear temporary home holiday whiteboard preview (`params.id`) or replay the animation |
| `audio.play` / `audio.stop` | Play reader word/sentence pronunciation via swappable `{ play, stop }` player (currently browser `ja-JP` TTS) or stop active playback and clear states |

Screens: `loading`, `home`, `picker`, `reader`, `toc`, `glyph`, `card`, `quiz`, `quiz-play`, `settings`. Storage keys: `study-minna-no-nihongo-vocabulary-basic-settings`, `study-minna-no-nihongo-vocabulary-basic-theme`, `study-minna-no-nihongo-vocabulary-basic-quiz` (localStorage), and `study-minna-no-nihongo-vocabulary-basic-dict` (IndexedDB, store `lists`), with one-time migration from `words-*` keys.

## Tasks T1–T9 (acceptance checklist; all delivered)

- **T1 Engine skeleton:** Vite/Vue/Vitest configured (`base /study-minna-no-nihongo-vocabulary-basic/`, `outDir output`), unknown-command → `ok: false`, no business logic in `.vue`.
- **T2 Manifest and boot:** `scripts/write-sha256.mjs` + `src/data/vol-manifest.json` (50 lessons), `dict/vol.bin` archive packer, `app.boot` verified with `fake-indexeddb` and in-memory ZIP tests.
- **T3 Loading, home, blue theme:** Loading logo + arc spinner, three-line home head with subtitle-row theme switch, three home buttons (`單詞` / `練習` / `測驗`), About sheet, zero colour literals outside `app.css`.
- **T4 Picker:** Per-mode lessons (`words`, `card`), `card` direction (`jp-zh` / `zh-jp`), inert empty-lesson guards, disabled `開始` labels.
- **T5 Word reader:** Single-entry block (`WordWhiteboard`, display word + ruby, gloss, pills, `note`, 5 sampled sentences, clickable `字形對照`), 5-slot swipe paging, `toc` romaji search, `words` settings persistence.
- **T6 Cards:** Face/back by direction, 3D flip, 9-slot paging window, `只顯示平假名` / `一開始顯示讀音` / `顯示平假名注音`, bowing-emoji completion screen without score.
- **T7 Blank quiz shell:** Placeholder `quiz` screen completed cleanly before the full 24-mode quiz overhaul replaced it.
- **T8 Motion and archive build:** Drawn 4px scrollbars, overscroll touch guard, reduced-motion CSS, offline build emitting 50-entry `output/dict/vol.bin` without `schema.json`.
- **T9 Analytics hook:** `src/config/analytics.js`, `src/analytics/page-view.js`, `src/analytics/gtm.js`, `session.screen` watcher in `src/main.js` (empty IDs inject no script; localhost skipped automatically).

## Verification (current, 2026-11-30)

- `npm test`: **51 files / 392 tests passing** (`pretest` runs `node scripts/write-sha256.mjs --check` → `manifest ok: 50 lessons`), including `color-literal.test.js`, `validate-drawing.test.js`, `scenes.test.js`, `kana-pad.test.js`, `progress.test.js`, `settings.test.js`, `word.test.js`, `reader-view.test.js`.
- `npm run build`: succeeds offline (`output/index.html`, `output/dict/vol.bin` with 50 lessons at 1,294 KB zip from 12,115 KB raw, separate `phaser` chunk).
- Targeted Playwright check against `vite preview`: verified `words` settings 3 switches (`不顯示動畫` default off, persistence, `.whiteboard-frame` hidden when on + after reload, restored when off, zero `pageerror`). Full `scripts/browser-check.mjs` aborted at pre-existing line 820 (`nokanji` instant-retry timeout).
- `vol/` counts: 50 lessons; 1,747 entries; 34,940 sentences (20 per entry); 1,747 Rough.js memory drawings; 461 `kanji: null`; 700 `note`; 1,724 `kanji_note`; every `image` is `null`; no empty lessons (11–54 entries).
