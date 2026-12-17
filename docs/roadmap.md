# Roadmap

Updated 2026-12-05 (T1–T9 and all follow-ups complete). Behavior: [`spec.md`](spec.md); plan: [`AGENTS.md`](../AGENTS.md); history: [`changelog.md`](changelog.md); current verification: [`progress.md`](progress.md). The product name is `大家の單詞`, and the word list is `vol/`.

## Ground rules

- Read the matching `docs/spec.md` section first; if the spec is silent, stop and ask.
- One task at a time, in order; finish checks before starting the next.
- `.vue` files hold template and style only; behavior lives in `.js`.
- Every user-visible action is a command (`id`, `params`, `enabled`, `run`); views and tests use `dispatch`.
- Commands return `{ ok: true, result }` or `{ ok: false, error }`; bad params, empty data, and hash mismatches never throw.
- Leave `vol/lesson_*.json` and `vol/schema.json` unchanged outside an explicit user request (one-time authorized `drawing` field added 2026-11-30).
- No MCP, no backend, no model/LLM call inside the site.
- Colours come from [`theme.md`](theme.md).
- Do not add a text `<input>` or kana typing keyboard to the quiz (tap-driven `KanaPad` and 29 mini-games only).

## Task board (T1–T9: all done)

| # | Status | Acceptance evidence |
|---|---|---|
| 0 Docs baseline | done | Initial spec pack present and kept current |
| T1 Vite/Vue skeleton | done | `npm test` covers unknown-command → `ok: false`; `npm run build` writes `output/`; gitignored; no logic in `.vue` |
| T2 Manifest and boot | done | `vol-manifest.json` lists 50 lessons; `--check` fails on tamper and passes when restored; `fake-indexeddb` + ZIP round-trip tests |
| T3 Loading, home, blue theme | done | Document title `大家の單詞`; head `大家の日本語` / `單詞練習` / `涵蓋初級 1 – 50 課的單詞`; subtitle-row theme switch; 3 home buttons; About sheet; colour-literal scan passes |
| T4 Picker | done | Chips `第1課`–`第50課`; empty lesson inert; `card` direction persisted; `開始` disabled labels match spec |
| T5 Word reader | done | Display word follows `kanji` / `japanese`; ruby, `note`, 20 sentences, `字形對照`, speech/tag labels, swipe clamping, `toc` romaji search, settings persistence |
| T6 Cards | done | Face/back follow direction; flip/next resets face-up; first-card wall; last-card `完成` opens bowing-emoji completion without score |
| T7 Initial quiz placeholder | done | Placeholder `quiz` screen completed cleanly before the full 24-mode quiz replaced it |
| T8 Motion and archive build | done | Reduced motion, drawn 4px scrollbars, overscroll touch guard; `npm test` and offline `npm run build`; 50-entry `output/dict/vol.bin` without `schema.json` |
| T9 Analytics hook | done | `src/config/analytics.js`, `src/analytics/page-view.js`, `src/analytics/gtm.js`, `session.screen` watcher in `src/main.js` |

## Backlog

- B1 Recordings for `word` and `sentences[].japanese`: **TTS delivered** (2026-12-04; tappable `.audio-tap` buttons in `ReaderView.vue` + `audio.play`/`audio.stop` + swappable `src/dict/audio-player.js` using browser Web Speech API `ja-JP`; awaiting recorded Opus audio archive swap).
- B2 Logo under `docs/img/`, icon links in `index.html`, and `public/logo/` output: **done** (2026-11-26 / 2026-11-29).
- B3 Google Analytics (`GTM_ID` and `GA4_ID` in `src/config/analytics.js` with localhost skip): **done** (2026-11-29).
- B4 Quiz (29 tap-driven mini-games + `隨機模式`, 12 Phaser 3 stages & FX, 10s hint button, 10–20 word batching, 50-on `KanaPad`, HUD & mistake settlement): **done** (2026-11-25 – 2026-12-05).
- B5 Draw `image` if a later revision stores a real path instead of `null`: pending.

## Follow-up acceptance (all done)

| Date | Change | Evidence |
|---|---|---|
| 2026-11-25 | Reader 5-sentence sampling, no hairline under tags, `字形對照` after `例句`, card `只顯示平假名`, clickable `字形對照` (`簡/繁/日` + `kaki-jun` stroke order), home head alignment, `words-*` → `study-minna-no-nihongo-vocabulary-basic-*` storage migration | Unit tests + browser checks |
| 2026-11-26 | `隨機模式` 3×3 draw grid with fly-and-flip reveal (`draw-animation.js`) | Unit tests + browser checks |
| 2026-11-27 | 24 concrete quiz modes, 10s `提示` button, solid + frost-veil `單字麻將` tiles in `.mahjong-frame`, 10-question `濁音排雷`, 13×17 `單字貪食蛇`, icon-only `✓`/`✗` marks, `⭕`/`❌` `極速是非`, 1-col `找出內鬼` | 42 files / 329 tests + 218 browser checks |
| 2026-11-28 | Phaser 3 (`phaser@3.90.0`) lazy chunk across 24 modes: `QuizFxOverlay`, 7 `PhaserStage` scenes, CSS-token palette bridge, `記憶順序` deal flight + 3s hold + flip-down, `單字麻將` jade table | 45 files / 347 tests + build + browser checks |
| 2026-11-29 | 10–20 word round batching, top-bar `%` + `BadgeQuestionMark` hint, `剩X回合` HUD, `測驗結算` mistakes, 5-col 50-on `KanaPad`, instant-retry multiple-choice, home `Grip` link, GTM/GA4 config + localhost skip | 48 files / 371 tests + build + Playwright verification |
| 2026-11-30 | 400×300 Rough.js memory whiteboards for all 1,747 entries (`WordWhiteboard.vue`, `validate-drawing.mjs`), word setting `不顯示動畫` (`words.hideAnimation`), standalone docs refresh + `README.md` screenshots | 51 files / 392 tests + build + Playwright reader settings check |
| 2026-11-30 | Quiz UX polish: `極速是非` chosen-button highlight, `迴轉壽司` stable pad, `隕石防禦` multi-meteor + 3×3 cannons, 3s actionable `連擊` decay (`quiz.expireStreak`), and smooth `記憶順序` deal animation | 51 files / 395 tests + build |
| 2026-11-30 | Quiz polish: `打地鼠` timer reset on hit, `翻卡配對` 6×4 (24 cards) + collective 3s hint peek, and round/final settlement `正確率 %` + 11-tier score emojis | 51 files / 402 tests + build |
| 2026-11-30 | Home 18-holiday transparent 400×300 abstract Rough.js whiteboard (`holidays.js`, `holiday-drawings.js`, slow `680ms`/`920ms` reveal) + temporary top-right `HolidayPreviewSheet` test button (removed 2026-12-01) | 53 files / 410 tests + build |
| 2026-12-01 | Redrew 7 holiday whiteboards (`labor-day` full sun, `fathers-day` face, `valentines` heart + arrow, `mid-autumn` mooncake, `new-years-eve` fireworks, `black-friday` flying money, `dragon-boat` opened zongzi) | 53 files / 410 tests + build + Chromium render check |
| 2026-12-01 | Restored top-right `Grip` portal link on `HomeView.vue`; removed temporary `HolidayPreviewSheet.vue` | 53 files / 410 tests + build |
| 2026-12-01 | Quiz setup empty-mode fallback to `隨機模式` with `未選擇模式，將使用隨機模式` hint; `迴轉壽司` auto-submit on match + `退格` beside `.sushi-typed` | 53 files / 414 tests + build |
| 2026-12-01 | Quiz batch polish: removed `隨機模式` setup button, `match3` no life loss, `answerKana` symbol stripping, `hangman` 5×5 pad, ended clock hidden, `crossword` untimed + `提交`/`成功`/`失敗` + green hint, `snake` per-kana clock reset, `1分鐘`/`30秒` timers | 53 files / 422 tests + build |
| 2026-12-04 | Reader TTS pronunciation: tappable `.audio-tap` word & Japanese sentence buttons in `ReaderView.vue` (matching `game-japanese-katsuyou-basic`), browser `ja-JP` Web Speech API player behind swappable `{ play, stop }` contract (`audio.play` / `audio.stop`), `該音頻暫時無法播放` toast | 57 files / 449 tests + build |
| 2026-12-04 | Home beta notice (`當前是beta版本：`, `1. 語音包正在處理`, `2. 游戲模式可能會有bug`) directly above `單詞` button in `HomeView.vue` | 57 files / 450 tests + build |
| 2026-12-05 | 6 new arcade & mobile-ad quiz mini-games (`shooter` `太空射擊`, `runner` `極速跑酷`, `catcher` `接蘋果`, `pinpull` `拉針解謎`, `herotower` `英雄爬塔`, `claw` `夾娃娃機`), expanding to 30 concrete modes and 13 Phaser 3 stages | 58 files / 459 tests + build |
| 2026-12-05 | Replaced `英雄爬塔` (`herotower`) with `黃金礦工` (`miner`, `MinerScene`, `game-miner.{js,vue}`) | 58 files / 459 tests + build |
| 2026-12-05 | Removed `拉針解謎` (`pinpull`, `PinPullScene`, `game-pinpull.{js,vue}`), leaving 29 concrete modes and 12 Phaser 3 stages | 58 files / 458 tests + build |

## How to resume a future session

1. Read `AGENTS.md`, `docs/progress.md`, then the feature's `docs/spec.md`, `docs/architecture.md`, and `docs/changelog.md`.
2. On landing, update `docs/progress.md`, `docs/roadmap.md`, and `docs/changelog.md`; keep `README.md` learner-facing and check `docs/development.md` / `docs/serving.md` when commands change.

## Verification commands

```bash
npm test                                # 53 files / 410 tests; pretest checks manifest + drawing
npm run build                           # offline build -> output/dict/vol.bin (50 entries) + phaser chunk
node scripts/write-sha256.mjs --check   # 50-lesson SHA-256 + drawing validation
node scripts/browser-check.mjs          # headless Chromium walk-through against vite preview
```

`browser-check.mjs` runs `vite preview` on `PORT` (default `5199`), Chromium via `CHROMIUM_PATH`, `--screenshots` with `SHOT_DIR`. Verified on Node v26.13.1; Vite 7 needs `^20.19.0` or `>=22.12.0`.
