# Changelog

## 2026-11-30 — Rough.js memory whiteboards, word setting 不顯示動畫, and documentation refresh

Added hand-drawn 400×300 Rough.js memory whiteboards across all 50 lessons, added a setting to hide them in the word reader, and refreshed all project documentation (`vol/` drawing data added under explicit authorization):

- **400×300 Rough.js memory whiteboards (`vol/lesson_1.json`–`lesson_50.json`, `scripts/validate-drawing.mjs`, `WordWhiteboard.vue`, `src/study/whiteboard.js`, `ReaderView.vue`).** Generated and validated `"drawing"` records for all 1,747 entries (6–12 primitives inside `x: 35–365`, `y: 35–265`, pure-kana `reading`, mora-aligned `pitch`), enforced validation in `scripts/write-sha256.mjs`, mounted `WordWhiteboard` above `.word-block` with light/dark `--board-*` tokens in `src/styles/app.css`, added bottom-right icon-only `<RotateCw>` replay (`word.replayDrawing`), and reset `session.drawingPlayCount` on navigation/`study.start`.
- **Word setting `不顯示動畫` (`src/dict/settings.js`, `src/study/window-views.js`, `src/commands/word.js`, `SettingsView.vue`).** Added `words.hideAnimation` (default `false`, persisted under `study-minna-no-nihongo-vocabulary-basic-settings`) and the `不顯示動畫` toggle row in Word settings; when on, `readerEntries` returns `drawing: []` so `WordWhiteboard` does not render, and `word.replayDrawing` is disabled.
- **Standalone documentation refresh (`README.md`, `AGENTS.md`, `docs/*.md`).** Updated `README.md` with centered logo (`docs/img/logo-512.png`) and both screen previews (`docs/img/main.png`, `docs/img/study.png`), synchronized all engineering docs (`AGENTS.md`, `spec.md`, `architecture.md`, `theme.md`, `data-contract.md`, `development.md`, `serving.md`, `roadmap.md`, `progress.md`, `changelog.md`) to current code state, and made every document fully self-contained.
- **Verification.** `npm test` (`pretest` ran `write-sha256.mjs --check` → `manifest ok: 50 lessons`) — 51 files, 392 tests pass; `npm run build` succeeds offline (`output/dict/vol.bin` 50 entries); targeted Chromium Playwright check against `vite preview` verified the 3 Word settings switches, `不顯示動畫` persistence, hiding on toggle/reload, and restoration when turned back off (zero `pageerror`). Full `scripts/browser-check.mjs` stopped at pre-existing line 820 (`nokanji` instant-retry timeout).

## 2026-11-29 — Home Grip portal link, Analytics config, and quiz HUD / KanaPad / instant-retry polish

- **Home top-right `Grip` portal link (`HomeView.vue`, `home-view.test.js`, `docs/spec.md`).** Added a 48×48 `.icon-button.home-portal` `<a href="/">` (`aria-label="返回應用首頁"`) at the top-right content corner of `.home` (absent on `loading`).
- **Google Tag Manager & GA4 configuration (`src/config/analytics.js`, `src/analytics/gtm.js`, `src/analytics/page-view.js`).** Set `GTM_ID` (`GTM-TWMLJCSK`) and `GA4_ID` (`G-JS25JWJVT2`) and skipped script injection/page-view tracking automatically on `localhost` and `127.0.0.1`.
- **10–20 word batching, HUD & mistake settlement (`progress.js`, `engine.js`, `commands/quiz.js`, `QuizPlayView.vue`).** Partitioned selected words into 10–20 word batches (`partitionBatches`), displayed `<mode> <N>%` (`roundProgress`) in the top bar, moved the 10s hint button to top-right `BadgeQuestionMark`, rendered `剩X回合` + `生命` + `分數` + `連擊` pills in `.quiz-round-head`, and listed deduplicated missed words (`run.mistakes`) on `測驗結算`.
- **單字貪食蛇 & 記憶順序 polish (`game-snake.js`, `memory-deal.js`, `game-memory.vue`, `quiz-games.css`).** Halved initial snake distractors (`11–14`), preserved grid and snake across words with incremental distractors (`3–5`) and crowded eviction, and smoothed `記憶順序` final-card flip timing (`CHECK_FLIP_DELAY_MS`).
- **Shared 5-column 50-on `KanaPad` (`kana-pad.js`, `KanaPad.vue`, `game-{wordle,hangman,crossword}.{js,vue}`).** Replaced the 6×6 grid with a 5-column gojuon pad, right-hand mode toggles (`切換片假名`/`切換平假名`, `清音`, `濁音`, `切換小寫`), and appended special symbols (`ー～…、。`) + extra target characters.
- **Instant-retry multiple-choice (`engine.js`, `games/game-{nokanji,kanatrap,fillblank,oddone,spottypo}.js`, `BossScene.js`, `QuizPlayView.vue`).** Wrong taps across all 7 multiple-choice modes display red `✗`, disable only that button (`wrongIndices`), deduct 1 life, log mistakes, and stay on `phase === 'ask'` for immediate retry.

## 2026-11-28 — 記憶順序 deal/3s-flip & 單字麻將 jade table redesign

- **記憶順序 deal flight, 3s hold, and staggered flip-down (`memory-deal.js`, `game-memory.vue`, `quiz-games.css`).** Added `src/study/quiz/memory-deal.js` (`DEAL_STAGGER_MS = 360`, `DEAL_TOTAL_MS = 1220`, `MEMORY_HOLD_MS = 3000`, `FLIP_DOWN_MS = 520`, `measureDealOffsets`) and `memory-deal.test.js`. Tapping the bottom pile deals cards sequentially into Slot 1 → Slot 2 → Slot 3, holds all three words readable for 3s, and flips them face-down before revealing the 6 中文 choices.
- **單字麻將 jade baize table & 3D ivory tiles (`MahjongScene.js`, `game-mahjong.vue`, `app.css`, `quiz-games.css`, `palette.js`).** Added `MahjongScene` as the 7th bespoke Phaser 3 stage with `--mahjong-felt`, `--mahjong-felt-deep`, `--mahjong-face`, `--mahjong-lip`, `--mahjong-rack-bg`, and `--mahjong-rack-slot` tokens, layered `box-shadow` 3D bevels, uniform frost veil on blocked tiles, 7-slot wooden rack with pair glow cues, and gold triple-clear arcs/bursts.

## 2026-11-28 — Phaser 3 overhaul for all 24 quiz modes

Upgraded all 24 quiz game modes and `quiz-play` with **Phaser 3** (`phaser@3.90.0`):

- **Lazy Phaser 3 runtime & CSS-token palette bridge.** `src/study/quiz/phaser/loader.js` dynamically imports `phaser` only on `quiz-play` into a separate `phaser` Vite chunk (`vite.config.js`). `host.js` mounts `Phaser.CANVAS` with `ResizeObserver`; `palette.js` reads `--game-*` CSS custom properties from `src/styles/app.css` so zero colour literals live outside `app.css`.
- **Global Phaser FX overlay (`QuizFxOverlay.vue`, `fx-stage.js`, `fx-api.js`).** Transparent viewport canvas firing radial bursts, floating score/combo popups, lightning arcs, miss sparks, hint beacons, draw-reveal starbursts, and round/victory confetti.
- **Six bespoke Phaser 3 stage scenes (`src/study/quiz/phaser/scenes/`).** `BossScene`, `FallingScene`, `WhackScene`, `SnakeScene`, `SushiScene`, and `HangmanScene` render animated stages behind crisp DOM CJK controls.

## 2026-11-27 — Boss 戰 marks, 極速是非 ⭕/❌, 找出內鬼 list, 6×6 kana pads

- **Boss 戰 / 選擇題:** moved `✓` / `✗` marks into an absolutely positioned right slot (`choice--with-mark`) so labels stay centred.
- **極速是非:** icon-only `❌` / `⭕` buttons; wrong judgements highlight card and button red and advance after ~3s (`~0.5s` on correct) via `quiz.next`.
- **找出內鬼:** single-column row list (`.oddone-grid--list`), Japanese left and Chinese right.
- **猜假名 / 五十音劊子手 / 迴轉壽司:** 6×6 pads via `buildKanaPad` (later upgraded to 5-column 50-on `KanaPad` on 2026-11-29) and fixed `buildPad` shuffle-then-take termination in `迴轉壽司`.

## 2026-11-27 — 單字麻將 tile faces, 24-mode pruning, 10s 提示 button, mode polish

- **單字麻將:** framed pile + 7-slot tray inside `.mahjong-frame`, built provably solvable 24/30/54-tile 羊了個羊-style pyramids (`solutionOrder`), and replaced whole-tile blocked opacity with a solid face + uniform frost veil (`--mahjong-veil`, `--mahjong-blocked-ink`, `--mahjong-side`, `--shadow-tile`).
- **Mode set & polish:** retired `三元消消樂`, `振假名狙擊`, and `音拍猜謎` to keep 24 concrete modes + `隨機模式`; fixed `去漢字盲測` question advancement; expanded `濁音排雷` to 10 questions/round; rebuilt `單字貪食蛇` on a 13×17 grid with reserved route + 1s respawn (`respawn-timer.js`); reworked `翻卡配對` (4×5 + 3s peek), `消除下落` (solvable group + 10–20 clears), `路徑連接` (8×5 + measured SVG polyline), `記憶順序` (pile-to-slots), and `打地鼠` (1s-up / 2s-down cadence); added the 10s `提示` button across all concrete modes (`src/study/quiz/hint.js`).

## 2026-11-26 — 3×3 隨機抽卡 reveal

Changed `隨機模式` from 9×9 to a 3×3 draw grid (`DRAW_CARDS = 9`). Tapping a card flies and enlarges it to the centre while `.inner` flips `0° → 90° → 180°`, dims the other eight cards (`--draw-overlay`), holds ~1.1s showing `MODE_LABELS[card]`, returns to its slot, and dispatches `quiz.tap` (`src/study/quiz/draw-animation.js`).

## 2026-11-25 — Storage migration, home head, 字形對照 detail page, 只顯示平假名, quiz launch

- **Storage key migration:** renamed `words-settings` → `study-minna-no-nihongo-vocabulary-basic-settings`, `words-theme` → `study-minna-no-nihongo-vocabulary-basic-theme`, and IndexedDB `words-dict` → `study-minna-no-nihongo-vocabulary-basic-dict` (`lists`), migrating existing data on first read/open (`LEGACY_*` constants).
- **Home head & theme toggle:** aligned loading/home head to `大家の日本語` / `單詞練習` / `涵蓋初級 1 – 50 課的單詞`, with the round theme switch 8px to the right of `單詞練習` (`SiteHead.vue`).
- **Clickable `字形對照` detail page:** each comparison pair opens `GlyphView` (`簡 | 繁 | 日` table via `opencc-js` `tw` → `cn`, plus `播放筆順` stroke-order panels via vendored `code4fukui/kaki-jun` fetching KanjiVG at run time).
- **Word reader & card refinements:** removed hairline under tag pills, moved `字形對照` below `例句`, added seeded 5-sentence sampling (`session.runSeed`), added `只顯示平假名` (`card.showHiraganaOnly`) to flashcard settings, and replaced the placeholder quiz screen with the multi-mode `quiz` + `quiz-play` setup and round engine.

## 2026-11-23 — Initial vocabulary site baseline (T1–T9)

Built the static Vue 3 + Vite 7 SPA (`大家の單詞`) over the 50-lesson `vol/` vocabulary corpus (1,747 entries, 34,940 sentences): command registry (`dispatch`), SHA-256 manifest + `dict/vol.bin` archive boot with IndexedDB caching, blue light/dark CSS-token theme, lesson picker, 5-slot swipe word reader + `單詞目錄` romaji search, 9-slot 3D flashcards + completion panel, drawn 4px scrollbars + reduced-motion support, and the SPA `page_view` analytics hook.
