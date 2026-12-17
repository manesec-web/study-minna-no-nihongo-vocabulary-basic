# Progress

Last updated: 2026-12-05 (removed `拉針解謎` `pinpull`; 29 concrete modes and 12 Phaser stages).

**Status: complete.** T1–T9 and all post-T9 follow-ups are delivered. Behavior: [`docs/spec.md`](spec.md); plan/checklist: [`AGENTS.md`](../AGENTS.md); dated history: [`docs/changelog.md`](changelog.md); task evidence: [`docs/roadmap.md`](roadmap.md). Planned live URL: `https://manesec-web.github.io/study-minna-no-nihongo-vocabulary-basic/`.

## Current verification

| Command | Result |
|---|---|
| `npm test` | **58 files / 458 tests pass**; `pretest` runs `write-sha256.mjs --check` (`manifest ok: 50 lessons`) |
| `npm run build` | Succeeds offline (`output/index.html`, `output/dict/vol.bin` 50 entries, separate `phaser` chunk) |
| `node scripts/write-sha256.mjs --check` | 50-lesson SHA-256 manifest and all 1,747 `drawing` payloads consistent |
| Browser / Playwright check | Not run in this session |

- Environment here: Node v26.13.1; Vue 3.5 / Vite 7 / Vitest 3 (`Vite 7` requires Node `^20.19.0` or `>=22.12.0`).
- Build layout: `output/index.html`; `output/assets/` (app JS/CSS + separate `phaser` chunk + hashed `docs/img/` icons); `output/dict/vol.bin` (50 entries, 1,294 KB zip from 12,115 KB raw, served `application/octet-stream`); `public/logo/` static copy.
- `output/` is gitignored; Pages publishes the contents of `output/`.
- Data: 50 lessons (`vol/lesson_1.json` … `vol/lesson_50.json`), 1,747 entries, 34,940 sentences (20 per entry), 1,747 Rough.js 400×300 memory whiteboards (`drawing`), 461 `kanji: null`, 700 `note`, 1,724 `kanji_note` (23 `null`), every `image` is `null`, no empty lessons (11–54 entries).
- Browser harness needs Chromium (`CHROMIUM_PATH` when not in the default cache), starts `vite preview` on `PORT` (default `5199`), and accepts `--screenshots` with `SHOT_DIR`.
- Storage keys: IndexedDB `study-minna-no-nihongo-vocabulary-basic-dict` (`lists`); `localStorage` `study-minna-no-nihongo-vocabulary-basic-settings`, `study-minna-no-nihongo-vocabulary-basic-theme`, `study-minna-no-nihongo-vocabulary-basic-quiz`. Legacy `words-dict` / `words-settings` / `words-theme` keys migrate on first open/read (`LEGACY_*` constants).

## Latest delivered highlights (2026-11-28 – 2026-12-05)

- **Removed `拉針解謎` (`pinpull`) (2026-12-05):** deleted `game-pinpull.js`, `PinPullScene.js`, and `game-pinpull.vue`, removed `.pinpull-*` styles and `pinpull` entries from `modes.js`, `games/index.js`, `views/games/index.js`, `hint.js`, `progress.js`, `QuizPlayView.vue`, and updated tests and `docs/spec.md` (now 29 concrete modes and 12 Phaser 3 stages).
- **Replaced `英雄爬塔` (`herotower`) with `黃金礦工` (`miner`) (2026-12-05):** retired `game-tower.js`, `TowerScene.js`, and `game-tower.vue`, replacing it with `黃金礦工` (`src/study/quiz/games/game-miner.js`, `src/study/quiz/phaser/scenes/MinerScene.js`, `src/views/games/game-miner.vue`), featuring a swinging `-54°..+54°` winch pendulum, 5 staggered underground gold/gem nuggets, empty-cast tolerance, instant wrong-nugget retry, streak `$` gold bonus, `ArrowDown`/`s` cast support in `horizontal-input.js`, token-only `.miner-*` styles in `quiz-games.css`, and updated hint/progress/setup/SSR tests.
- **5 arcade quiz mini-games (2026-12-05):** expanded `CONCRETE_MODES` (`shooter` `太空射擊`, `runner` `極速跑酷`, `catcher` `接蘋果`, `miner` `黃金礦工`, `claw` `夾娃娃機`), each backed by pure engine modules (`src/study/quiz/games/game-{shooter,runner,catcher,miner,claw}.js`), shared horizontal keyboard/swipe input (`src/study/quiz/horizontal-input.js`), bespoke Phaser 3 stage scenes (`ShooterScene`, `RunnerScene`, `CatcherScene`, `MinerScene`, `ClawScene` — 12 stages total), thin Vue boards (`src/views/games/game-*.vue`), zero-literal token styling in `quiz-games.css`, hints (`hint.js`), progress (`progress.js`), and unit/SSR tests (`new-games-6.test.js`, `scenes.test.js`, `quiz-view.test.js`).

- **Home beta notice (2026-12-04):** added `.home-notice` (`role="note"`) inside `.home-actions` directly above the `單詞` button in `HomeView.vue` displaying `當前是beta版本：`, `1. 語音包正在處理`, `2. 游戲模式可能會有bug` using `--line`, `--surface`, `--note`, and `--ink-soft` tokens (`docs/spec.md`, `src/views/home-view.test.js`).

- **Reader TTS pronunciation (2026-12-04):** added tappable word (`.word.audio-tap`) and Japanese sentence (`.sentence-ja.audio-tap`) buttons in `ReaderView.vue` matching `/project/game-japanese-katsuyou-basic` styling (`.audio-tap--playing`, `.audio-tap--downloading` pulse, `.toast` `該音頻暫時無法播放` hint, zero colour literals outside `app.css`), `session.audio` (`src/engine/session.js`), `src/study/reader-audio.js`, `audio.play` / `audio.stop` (`src/commands/audio.js`, `src/commands/index.js`), and browser `window.speechSynthesis` TTS (`src/dict/audio-player.js`) behind a swappable `{ play, stop }` interface ready for future recorded Opus audio replacement.

- **Quiz rules & UX batch polish (2026-12-01):** removed the `隨機模式` button from `QuizView.vue` (`SETUP_MODES` = 24 concrete modes, migrating legacy `random: true` in `setup.js`); added `1分鐘` (`60`) and `30秒` (`30`) timer chips (`TIME_OPTIONS` in `modes.js`); stopped deducting a life on illegal `消除下落` (`match3`) selections (`engine.js`); added `answerKana` (`faces.js`) to strip special punctuation/placeholder symbols across all 8 character-input/grid modes and narrowed `SPECIAL_SYMBOLS` to `['ー']`; switched `五十音劊子手` (`game-hangman.js`, `game-hangman.vue`) to a randomised 5×5 (25-key) pad; deactivated and hid `.quiz-clock` when a round/game finishes (`commands/quiz.js`, `QuizPlayView.vue`); disabled countdown for `迷你填字` (`engine.js`, `game-crossword.js`), removed green-on-type, changed `檢查完成` to `提交` with `成功`/`失敗` status only, and wired 10s `提示` (`hint.js`, `game-crossword.vue`) to highlight correctly-filled cells green; and reset countdown on every eaten correct kana (`吃一字`) in `單字貪食蛇` (`game-snake.js`).
- **Quiz setup random fallback & 迴轉壽司 auto-submit (2026-12-01):** when neither `隨機模式` nor any concrete mode is selected in `QuizView.vue`, the `模式` header displays `未選擇模式，將使用隨機模式` (`usesFallbackRandom`) and `buildQuizRun` runs `隨機模式` across every concrete mode (`isEffectiveRandom`); in `迴轉壽司` (`game-sushi.js`, `game-sushi.vue`, `quiz-games.css`), matching the normalised reading auto-submits on `input`/`backspace` (`tryConsume`), removes `送出`, and places `退格` to the right of `.sushi-typed` inside `.sushi-input-row`.
- **Portal link restored (2026-12-01):** the temporary top-right `Sparkles` holiday test button and `HolidayPreviewSheet.vue` were removed; the `Grip` `<a href="/">` link is back on `HomeView.vue`.
- **Holiday whiteboard redraws (2026-12-01):** redrew `labor-day` (complete 8-ray sun), `fathers-day` (full face), `valentines` (heart + Cupid arrow), `mid-autumn` (fluted + cut mooncake with yolk), `new-years-eve` (drooping fireworks over skyline), `black-friday` (empty wallet, winged money flying away) and `dragon-boat` (opened zongzi) in `src/study/holiday-drawings.js`; verified visually in headless Chromium (light + dark), `npm test` 53 files / 410 tests pass, `npm run build` succeeds.
- **Home 18-holiday transparent 400×300 abstract whiteboards (2026-11-30):** added `src/study/holiday-drawings.js` (`HOLIDAY_DRAWINGS`, `HOLIDAY_STEP_DELAY_MS = 680`, `HOLIDAY_STROKE_DURATION_MS = 920`, including redrawn `fathers-day`, `labor-day`, `good-friday`, `new-years-eve`, `black-friday`, `dragon-boat`, `mid-autumn`) and `src/study/holidays.js` (Gregorian, floating weekday, Good Friday, Qingming, and Chinese lunar resolution) powering a borderless, transparent `WordWhiteboard` on `HomeView.vue`; added `holiday.preview` / `holiday.replay` (`src/commands/holiday.js`) and a temporary top-right `Sparkles` test button (removed 2026-12-01; `Grip` portal link restored).
- **Quiz polish — whack/pairs/accuracy (2026-11-30):** reset `打地鼠` (`game-whack.js`) `remaining` back to `initialSeconds` on every correct hit; fixed `翻卡配對` (`engine.js`, `game-pairs.vue`, `hint.js`, `commands/quiz.js`) to 6 rows × 4 columns (24 cards / 12 pairs) with a collective 3s peek on `quiz.hint`; and added round-end and final settlement `正確率 <N>%` + 11-tier score emojis (`ACCURACY_EMOJIS`, `accuracyPercent`, `pickAccuracyEmoji`, `recordAttempt` in `progress.js`, `commands/quiz.js`, `QuizPlayView.vue`).
- **Quiz UX polish — swipe/sushi/falling/streak/memory (2026-11-30):** fixed `極速是非` (`game-swipe.vue`) to highlight only the chosen `❌`/`⭕` button on correct judgement; removed per-tap pad reshuffle in `迴轉壽司` (`game-sushi.js`) so keys stay stable until the next plate; upgraded `隕石防禦` (`game-falling.js`, `FallingScene.js`, `game-falling.vue`) to multiple simultaneous meteors (`MAX_ACTIVE = 3`) with a 3×3 (9-cannon) Chinese grid; added 3s actionable `連擊` decay (`STREAK_DECAY_MS`, `isRoundActionable`, `quiz.expireStreak`); and redrew `記憶順序` card dealing (`memory-deal.js`, `game-memory.vue`, `quiz-games.css`) with decoupled GPU flight/flip animations over stationary slots and a fixed-height `.memory-dock`.
- **Word settings `不顯示動畫` & docs refresh (2026-11-30):** added `words.hideAnimation` (default `false`) in `src/dict/settings.js`, `src/study/window-views.js`, `src/commands/word.js`, and `src/views/SettingsView.vue` to hide `WordWhiteboard` and disable `word.replayDrawing`; updated `docs/spec.md`, `scripts/browser-check.mjs`, and refreshed all project markdown docs (with `docs/img/main.png` and `docs/img/study.png` in `README.md`).
- **400×300 Rough.js memory whiteboards (2026-11-30):** generated and validated `drawing` records across all 1,747 entries in `vol/`, enforced mora-aligned pitch and safe coordinates in `scripts/validate-drawing.mjs` + `scripts/write-sha256.mjs`, and built `WordWhiteboard.vue` + `src/study/whiteboard.js` with light/dark `--board-*` tokens and `<RotateCw>` replay (`word.replayDrawing`).
- **Home portal & Analytics (2026-11-29):** added top-right `Grip` portal `<a href="/">` (`aria-label="返回應用首頁"`) on `HomeView.vue`, and configured `GTM_ID = 'GTM-TWMLJCSK'` / `GA4_ID = 'G-JS25JWJVT2'` in `src/config/analytics.js` with automatic `localhost` / `127.0.0.1` skip in `src/analytics/gtm.js`.
- **Quiz HUD, batching, 50-on `KanaPad`, instant retry (2026-11-29):** `partitionBatches` (10–20 words/round), `roundProgress` / `roundsRemaining` / `recordMistakes` (`src/study/quiz/progress.js`), top-bar `<mode> <N>%` + top-right 10s `BadgeQuestionMark` hint, `.quiz-round-head` pills (`剩X回合` / `生命` / `分數` / `連擊`), `測驗結算` missed-word summary, 5-column 50-on `KanaPad`, persistent `單字貪食蛇` map, smooth `記憶順序` flips, and immediate `✗` disabled retry across all 7 multiple-choice modes.
- **Phaser 3 game overhaul (2026-11-28):** lazy-loaded `phaser@3.90.0` (`phaser` Vite chunk), `QuizFxOverlay` viewport FX canvas, 7 dedicated `PhaserStage` scenes (`BossScene`, `FallingScene`, `WhackScene`, `SnakeScene`, `SushiScene`, `HangmanScene`, `MahjongScene`), runtime CSS-token `palette.js`, `記憶順序` deal flight + 3s hold + flip-down (`memory-deal.js`), and `單字麻將` jade baize table.

## Follow-up history (one line per milestone)

Full dated detail: [`docs/changelog.md`](changelog.md).

| Date / ID | Change |
|---|---|
| T1–T9 | Engine/registry, 50-lesson manifest + `vol.bin` boot, loading/home/blue theme, picker, word reader + `toc`, 3D flashcards + completion, initial quiz shell, reduced-motion + scrollbars, analytics hook |
| 2026-11-25 | No hairline under reader tags; `字形對照` after `例句`; seeded 5-sentence sampling; card `只顯示平假名`; clickable `字形對照` detail page (`opencc-js` `簡/繁/日` + `kaki-jun` stroke order); subtitle-row theme toggle; `words-*` → `study-minna-no-nihongo-vocabulary-basic-*` storage migration; initial quiz setup + tap modes |
| 2026-11-26 | `隨機模式` 3×3 draw grid with fly-and-flip reveal (`draw-animation.js`) |
| 2026-11-27 | 24 concrete quiz modes across per-game modules; 10s `提示` button; 54-tile `單字麻將` pyramid + framed tray + frost veil; 10-question `濁音排雷`; 13×17 `單字貪食蛇`; icon-only `✓`/`✗` marks; `⭕`/`❌` `極速是非`; 1-col `找出內鬼`; `翻卡配對` 3s peek; `記憶順序` pile-to-slots; `打地鼠` 1s/2s cadence |
| 2026-11-28 | Phaser 3 (`phaser@3.90.0`) lazy chunk, `QuizFxOverlay`, 7 dedicated `PhaserStage` scenes, CSS-token palette bridge, `記憶順序` deal/3s-hold/flip, `單字麻將` jade baize table |
| 2026-11-29 | 10–20 word batching, HUD `%` + `剩X回合` + `測驗結算` mistakes, 5-col 50-on `KanaPad`, instant-retry multiple-choice, home `Grip` portal link, GTM/GA4 config + localhost skip |
| 2026-11-30 | 400×300 Rough.js memory whiteboards for all 1,747 entries, word setting `不顯示動畫`, standalone docs refresh + `README.md` screenshots |

## Known limitations / unverified paths

- Real iOS/Android hardware devices, Safari/Firefox, system IMEs, and human visual review of every quiz screen are not exercised automatically; `scripts/browser-check.mjs` runs headless Chromium only.
- Fixed-scale viewport is deliberate; Chromium reproduces pinch behavior but not Android double-tap zoom.
- Plain-HTTP LAN origins lack `crypto.subtle`; boot stops unless served from `localhost`, `127.0.0.1`, or HTTPS.
- `scripts/browser-check.mjs` line 820 (`nokanji`) expects the old reveal/next behavior after clicking `.choice.first()` and times out under the 2026-11-29 instant-retry rule when the first option is wrong.

## Why serving the repository root fails

Root `index.html` is the Vite entry (`/src/main.js`) and has no `dict/vol.bin`; GitHub Pages needs `output/` mounted at `/study-minna-no-nihongo-vocabulary-basic/`. Boot also requires a secure origin for `crypto.subtle` / IndexedDB and `application/octet-stream` for `dict/vol.bin`. Troubleshooting: [`docs/serving.md`](serving.md).
