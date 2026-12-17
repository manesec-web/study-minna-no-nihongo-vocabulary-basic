# Product spec

Revision 2, amended 2026-11-25 through 2026-12-05 (reader: no hairline under the tags, 例句 before 字形對照, five random example sentences, redesigned 字形對照, clickable 字形對照 detail page, 400×300 Rough.js memory whiteboard + 不顯示動畫 setting; card setting 只顯示平假名; home head copy + Grip portal link; storage key migration; quiz: 29 modes, Phaser 3 stage scenes & FX overlay, 10s 提示 button, 10–20 word batching, 50-on KanaPad, instant-retry multiple-choice). This file is the behavior authority. The app is built; T1–T9 and the follow-ups are delivered. The word list is in `vol/`: [`data-contract.md`](data-contract.md). Colour values live in [`theme.md`](theme.md). If a behavior is not here, stop and ask.

A single-page site for memorizing Japanese vocabulary. The product name is `大家の單詞`. Phones come first. On a computer the content column stays in the center. The head copy below is the product copy.

## Screens

State machine: `loading` → `home` → `picker` → (`reader` | `card`). `home` also opens `quiz` (quiz setup), which starts `quiz-play` and returns to `home`. `reader` opens `toc` and `glyph` and returns to the same word. `reader` and `card` open `settings` and return to the same item. `quiz` and `quiz-play` do not open `settings`. A reload starts at `loading` again.

The column is `min(100%, 480px)`, centered. At viewport widths of 550px or less the column is full-bleed: no side margins, radius, or shadow, and the gradient and grain are dropped so the column colour is the whole page. Above 550px the column keeps its frame.

Screen ids: `loading`, `home`, `picker`, `reader`, `toc`, `glyph`, `card`, `quiz`, `quiz-play`, `settings`. `picker` and `settings` read `session.mode`: `words` or `card`. `quiz` and `quiz-play` have no study mode.

### Theme

Only `home` shows the theme switch: 8px to the right of the 習 that ends the head's `單詞練習` line, vertically centered on that line. The head's subtitle row is a `1fr auto 1fr` grid, so the switch starts where the subtitle ends and the subtitle stays centered. It is a 36px round icon button. It draws `Moon` while the light theme is on and `Sun` while the dark theme is on. The accessible name is `切換為深色模式` or `切換為淺色模式`, matching the theme the press will turn on. `aria-pressed` is true in dark. The same string is the hover tooltip.

The site follows `prefers-color-scheme` until a press stores `light` or `dark` under localStorage key `study-minna-no-nihongo-vocabulary-basic-theme`. The CSS media query paints the OS theme on the first frame. A stored choice wins over the OS, including after reload, and an OS change while the page is open no longer repaints it. Nothing is written when the OS alone decided. An unrecognized stored value is ignored. No other screen shows the switch.

Colours: [`theme.md`](theme.md). No screen writes a literal colour.

### Loading

The loading screen opens on a square 1:1 logo icon (`src/assets/logo.jpg`, the site artwork copied from `docs/img/logo.jpg`) instead of the three-line head. Under it a circular arc spinner spins — a resting ring in the track colour with a sweeping accent-coloured arc — with no `Loading ...` line and no linear bar; the spinner is `role="status"` and labelled `載入中`. Under `prefers-reduced-motion: reduce` the arc holds still instead of spinning. The footer is `Build with ❤ by Mane` alone and opens the About sheet. The icon and the footer stay on screen while boot runs and while a failure offers retry; the spinner is swapped for the error text and 重試 button on failure. The loading screen has no theme switch.

A failure names the file, for example `載入失敗（lesson_2.json）`, prints the underlying reason under it, and offers a retry that runs `app.boot` again. An empty manifest is success, not a failure: boot finishes and the screen goes to `home`.

### Home

A 48×48 icon-only button sits at the top-right corner of the home content area, matching the right-most top-bar button slot in the reader and flashcards. It is the `Grip` portal link (`<a href="/">`, `aria-label="返回應用首頁"`). The loading screen does not show this control.

The head is three lines above the entries: the large title `大家の日本語`, the medium subtitle `單詞練習` under it, and the line `涵蓋初級 1 – 50 課的單詞` under that. The theme switch sits on the subtitle line. On any of the 18 supported holidays (元旦／新年, 情人節, 愚人節, 母親節, 父親節, 勞動節, 耶穌受難日, 諸聖節, 新年前夜, 黑色星期五, 春節, 清明節, 端午節, 中秋節, 重陽節翌日, 聖誕節, 聖誕節翌日, 感恩節 — or an active test preview), a borderless, transparent 400×300 abstract Rough.js whiteboard (`WordWhiteboard` with `transparent`, `:show-replay="false"`, `HOLIDAY_STEP_DELAY_MS = 680`, `HOLIDAY_STROKE_DURATION_MS = 920`, zero `text` primitives) renders between the head and the three buttons so the hidden motif unfolds slowly; tapping it replays the animation (`holiday.replay`). Directly above the `單詞` button sits a beta notice block (`role="note"`) reading `當前是beta版本：`, `1. 語音包正在處理`, `2. 游戲模式可能會有bug`. Three large buttons, stacked, in this order, with these exact labels:

1. `單詞` — `nav.go` to `picker` with mode `words`
2. `練習` — `nav.go` to `picker` with mode `card`
3. `測驗` — `nav.go` to `quiz`. It does not open the picker.

There is no fourth button. Each button is 60px tall.

The footer has two lines, `🥺 如果有 BUG 記得告訴我！` and `Build with ❤ by Mane`. Both open one About sheet:

- `本項目已經開源，` + link + `可以獲得源代碼。` The link is `https://github.com/manesec-web/study-minna-no-nihongo-vocabulary-basic` and opens in a new tab.
- `意見 & Bug 反饋：` then an ordered list: `提交ISSUE` opens `https://github.com/manesec-web/study-minna-no-nihongo-vocabulary-basic/issues/` in a new tab, and `或者發送郵件到` + a `mailto:` link whose text is `mane@manesec.com`.
- `🥺 どうもありがとうございます。` The control `關閉` closes the sheet.

### Lesson picker

`words` and `card` only. Back returns to `home`. The title is `詞彙`. On the right, `全選` selects every lesson whose `vols` array is non-empty when any of those is unselected, and clears them when they are already all selected. The label is `全選` until that set is fully selected, then `取消全選`.

Chips are `第1課` through `第50課`, in lesson order. Three looks: has entries and not selected — outline; has entries and selected — filled; `vols` is empty — grey, the button does nothing, hover tooltip `該課沒有單詞`. A disabled button does not take keyboard focus. In the shipped files every lesson has entries, so every chip is selectable. The grey state stays for a file that is later emptied.

`words` mode ends there. `card` mode adds a `方向` block under the chips: a single choice of two chips. `quiz` has no direction and no picker.

| id | Label | Default |
|---|---|---|
| `jp-zh` | `看日文，答中文` | `card` |
| `zh-jp` | `看中文，答日文` | — |

One direction is always selected, so the block cannot be empty. The choice is stored for `card` only. It is not on the settings screen. Changing it means leaving the run and starting again.

`開始` sits in the footer. It is disabled, with red text and a red 1px border on a transparent background, in these cases, and the label is the message itself:

| Condition | Label |
|---|---|
| Manifest has no lessons | `單詞列表尚未放入` |
| No lesson selected | `請至少選擇一門課程才可以開始` |
| Otherwise | `開始` |

An empty lesson cannot be selected, so a press of `開始` always has at least one entry. `study.start` builds the run and opens `reader` or `card` to match the mode. The reader list is the selected lessons in order, and inside a lesson the `vols` order. The card list is those same entries, shuffled once at start. Each of `words` and `card` remembers its own lesson numbers under `study-minna-no-nihongo-vocabulary-basic-settings`.

### Word reader

Top bar, pinned: back (to the picker), the title `單詞`, a `目錄` button (`List`), then a settings gear (`Settings`). The body is one entry, top to bottom:

- A 400×300 Rough.js memory whiteboard (`WordWhiteboard`) at the top of the entry when `drawing` steps are present and 不顯示動畫 is off, drawing the 6–12 steps sequentially on reveal (or immediately under `prefers-reduced-motion: reduce`), with a bottom-right icon-only replay button (`RotateCw`, no text label) dispatching `word.replayDrawing`.
- The display word, centered. When 顯示平假名注音 is on and `kanji` is a string, ruby follows Readings. When the switch is off, or `kanji` is `null`, the display word is drawn with no ruby.
- `chinese`, centered, printed exactly as stored.
- One centered row of pills: `第N課`, then the speech label from [`data-contract.md`](data-contract.md), then each tag label. Drawn once.
- `note`, when it is a string, left-aligned, in `--note`.
- When 顯示例句 is on: a `例句：` label, then a random sample of 5 sentences from that entry, or every sentence when the entry has fewer than 5. The sample is a pure function of `session.runSeed` (drawn in `study.start`) and the entry's lesson and index, so paging away and back, or opening settings or 單詞目錄, does not reshuffle. A new 開始 draws a new seed. The five sentences stay in dictionary order. Do not invent sentences and do not edit `vol/`. Japanese line then Chinese line. Inside the Japanese line, every exact occurrence of the display word is painted `--highlight`. The sentence text is not rewritten. The Chinese line is plain.
- `字形對照`, only when `kanji_note` is an object, after the 例句 block (or after `note` / the pills when that block is hidden or empty). The heading is `字形對照`, left-aligned. The `summary`, every comparison row, and any `note` under a pair stay centered in the reader column. Under the heading, `summary` as written, in muted text so it does not compete with the pairs, then one comparison row per `details` item, stacked in a single centered column. Each row shows the `zh` glyph with the caption `繁` (`lang="zh-Hant"`, `Noto Sans TC` first), then an arrow, then the `jp` glyph with the caption `日` (`lang="ja"`, Japanese fonts from the system stack first) when `zh` is a string. When `zh` is `null`, the row shows only the Japanese side; do not invent a Chinese stand-in. When `note` is a string, it is printed under that pair in `--note`, also centered. Glyph strings are printed exactly as stored. Do not rewrite 台 as 臺. The heading is not stored in the data and is not repeated inside `summary`. Every comparison row is a button: it is keyboard-focusable, looks interactive, and a press opens that pair's 字形對照 details page (below).

`image` is not drawn. There is no hairline under the tag row. Later blocks — `note`, the 例句 block, and 字形對照 — are separated from each other by a hairline. No tinted panel. A word opens at the top of the page.

Paging: see Motion. At 550px or less, swipe right-to-left for the next word and left-to-right for the previous. The strip tracks the finger 1:1, clamped to one word, and the neighbor peeks in. The first word does not move backward and the last word does not move forward, at any distance. A release past 72px changes the word; a shorter drag settles back. Vertical movement stays page scroll. Above 550px a drag selects text and only the footer changes the word.

The footer is pinned: `上一個` and `下一個`, 50px, disabled at the ends. There is no completion screen. The window keeps 5 words mounted, current item in the 3rd slot.

A tap on the display word or a Japanese example sentence line plays its Japanese pronunciation via `audio.play`; a tap on a `字形對照` comparison row opens its details page. `chinese`, the Chinese sentence line, and `note` are not tappable.

### Voice audio in the reader

Both the display word (`.word.audio-tap`) and every Japanese example sentence line (`.sentence-ja.audio-tap`) in the word reader are `<button type="button">` tap targets using the same subtle styling as the settings icon button (`background: transparent`, `border: 0`, `border-radius: 8px`, `--tint` on fine-pointer hover and while active). Only one target is tinted at a time (`audio-tap--playing`), `.audio-tap--downloading` pulses `--tint` for future downloadable bins (static under `prefers-reduced-motion: reduce`), and navigating to another word or leaving the reader runs `audio.stop`.

Currently, `audio.play` speaks via the browser's built-in Web Speech API (`window.speechSynthesis`, `ja-JP` voice preferred, reading `entry.japanese` for words and `sentence.japanese` for sentences with placeholder symbols stripped) through a swappable `{ play, stop }` player in `src/dict/audio-player.js`, so recorded audio archives (e.g. Opus `lessonX.bin`) can replace TTS later without changing `ReaderView.vue`, `session.audio`, or `src/study/reader-audio.js`. When speech synthesis is unavailable or fails, `session.audio.hint` shows the toast `該音頻暫時無法播放` for 2.2 seconds.

### 字形對照 details

Opened by a press on a 字形對照 comparison row in the word reader. Back returns to the reader at the same word. The title is `字形對照`. No gear and no directory.

The body, top to bottom:

- A table with exactly three columns, `簡`, `繁`, `日`. `繁` is the pair's `zh` and `日` is the pair's `jp`, both printed exactly as stored. `簡` is produced with opencc-js, Traditional Chinese to Simplified Chinese, using the Taiwan-to-Mainland config (`tw` → `cn`); mappings are never typed by hand. Same-code pairs such as `漢` / `漢` still show all three cells. When `zh` is `null` (和製字 / kokuji), the `簡` and `繁` cells are empty (`—`) and only `日` shows the Japanese character; no Traditional or Simplified stand-in is invented. The `簡` cell is `lang="zh-Hans"`, `繁` is `lang="zh-Hant"`, `日` is `lang="ja"`.
- The pair's `note`, when it is a string, centered in `--note`.
- A `播放筆順` primary button. Pressing it replays the stroke-order animation.
- Two stroke panels side by side: Traditional Chinese (`繁`) on the left and Japanese (`日`) on the right. Stroke data comes from the kaki-jun library (`code4fukui/kaki-jun`), which fetches KanjiVG vectors at run time; the site does not bundle or invent stroke data. The fetched drawing is recoloured to `--ink` (stroke) and `--muted` (stroke numbers), so it stays visible in the dark theme. When a side has no KanjiVG data — including a Traditional form KanjiVG does not carry, or a network failure — that panel shows `無筆順資料` and the other side and the rest of the page keep working. Under `prefers-reduced-motion: reduce`, `播放筆順` shows the completed glyph instead of the per-stroke reveal.

### 單詞目錄

Opened from `目錄`. It lists the frozen reader run, so it does not re-read settings when it opens.

- Top: back (to the reader, same word), title `單詞目錄`, a `搜尋` button (`Search`). No gear.
- The search box pins under the bar: 44px, placeholder `搜尋單詞、讀音或課號`, clear button `X`.
- A row matches when the query is a substring of `kanji` (when it is a string), of `japanese`, or of the lesson number. A Latin query is Hepburn romaji and is converted to kana before the `japanese` match, including macrons (`kyō` / `kyou`), the small つ (`itta`), and katakana readings matched as hiragana. The matched slice of the display word is painted `--error`. A lesson-number match paints nothing. A lesson whose rows all fail leaves no heading. No match: one muted line, `沒有符合的單詞`.
- Clearing or closing the box restores the full list. Leaving the screen discards the query. The query does not change the reader's current word.
- Groups follow lesson order. A heading is `第N課`. Each row is one entry: the display word on the left, no reading, no speech tag. Rows are 44px outlined buttons, 8px apart. The current entry is `aria-current="true"` and its label uses `--accent`. Opening the list scrolls that row into view.
- A press runs `word.goto` for that entry's index and returns to the reader.

Card and quiz do not open this screen. The quiz page has no list.

### Word settings

Back returns to the reader and keeps the current word.

- `顯示平假名注音` — switch, default on.
- `顯示例句` — switch, default on. Off hides the `例句：` block.
- `不顯示動畫` — switch, default off. On hides the hand-drawn memory whiteboard in the word reader.

A separator between settings rows is its own 1px element in `--line`, not a border on the row. The first row has no rule above it. The last row has no rule under it.

### Cards

Title `練習（n/total）`, 1-based. The list order is the shuffle from `開始`.

Face, top to bottom:

- `jp-zh`: by default, the display word, with ruby only when `kanji` is a string and both 一開始顯示讀音 and 顯示平假名注音 are on; then the line `中文是什麼？`. When 只顯示平假名 is on, the face shows only hiragana: the entry's `japanese`, with katakana letters transcribed to hiragana. The long-vowel mark, punctuation, Latin, and any kanji already stored in `japanese` stay as written. No ruby. 一開始顯示讀音 has no effect. If `japanese` is empty, the display word is transcribed the same way; a reading is never invented.
- `zh-jp`: `chinese`; then the line `日文是什麼？`. 只顯示平假名 does not change this face.

A tap runs `card.flip`. The turn is a 3D `rotateY`, about 240ms, decelerating, not past 180°. The back shows the display word (ruby follows 顯示平假名注音 when `kanji` is a string), then `chinese`, then the speech pill and `第N課`. It does not show `note`, `字形對照`, or the example sentences. Another tap flips back to the face.

`上一張` / `下一張` walk the frozen order. A new card opens face-up. Paging matches the reader, including the 72px threshold and the 1:1 drag. The window keeps 9 cards mounted; only the current card can be turned; the others stay face-up. The right-hand control reads `下一張` until the last card, then `完成`. `完成`, or a forward swipe on the last card, ends the run and shows Completion. Arriving on the last card does not end the run. A backward drag on the first card moves nothing.

### Card settings

- `一開始顯示讀音` — switch, default on. Affects the `jp-zh` face only. When 只顯示平假名 is on, this switch is disabled: it looks unavailable, does not take keyboard focus, cannot be toggled, and has no effect on the face. Its stored value is kept and applies again when 只顯示平假名 is turned off.
- `只顯示平假名` — switch, default off. Affects the `jp-zh` face only. On, the question shows only hiragana as described under Cards.
- `顯示平假名注音` — switch, default on. Off removes ruby from the face and the back. The back still follows this switch when 只顯示平假名 is on.

### Quiz

Two screens: `quiz` is the setup screen, `quiz-play` is the round screen. The home `測驗` button opens `quiz`. Back on `quiz` returns to `home`; back on `quiz-play` also returns to `home`. Neither opens `settings` and neither has a study `mode`.

#### Quiz setup

Top bar, pinned: back (to `home`), title `測驗`. No gear. The body is four multi-select / single-choice blocks, then a sticky `開始`:

- `課次` — multi-select lesson chips `第1課`–`第50課` from the loaded dictionary, with a `全選` / `取消全選` control. An empty lesson is inert like the picker.
- `單詞數量` — single choice: `全部`, `100`, `50`, `30`, `10`.
- `模式` — multi-select of the 29 concrete modes (`選擇題`, `翻卡配對`, `消除下落`, `路徑連接`, `Boss 戰`, `記憶順序`, `拼字／打亂重組`, `快速反應`, `雙欄對決`, …, `太空射擊`, `極速跑酷`, `接蘋果`, `黃金礦工`, `夾娃娃機`; there is no `隨機模式` button). When no concrete mode is checked, the `模式` header displays the hint `未選擇模式，將使用隨機模式`.
- `生命` — single choice: `無限`, `10次`, `5次`, `3次`, `1次`.
- `時間` — single choice: `無限`, `1分鐘`, `30秒`, `10秒`, `5秒`, `3秒`.

`開始` is disabled, with red text and a red 1px border, until at least one lesson is selected; the disabled label is `請至少選擇一門課程才可以開始` (or `單詞列表尚未放入` when the dictionary has no lessons). A valid press runs `quiz.start` and opens `quiz-play`. The setup selections persist under localStorage `study-minna-no-nihongo-vocabulary-basic-quiz`; unknown fields are dropped on load.

#### Round structure

Each round uses 10–20 words (`partitionBatches`, avoiding small leftover rounds). `單詞數量` selects how many of the chosen lessons' words the whole quiz uses: `全部` uses every selected word, otherwise the number is capped at that count. The chosen words are shuffled once, then partitioned into 10–20 word rounds until every word is consumed; wrong answers and misses also count toward progression in non-retry modes so rounds advance through the selected words.

- When no concrete mode is checked, each round starts with a `隨機模式` 3×3 grid of nine face-down cards over all 29 concrete modes; tapping one reveals a concrete mode, which is then played with the next batch. After the round, a fresh 3×3 draw appears until words run out.

Each draw round picks one card only. A tap is one continuous reveal: the chosen card flies from its grid slot to the centre and grows to about `min(68vw, 270px)` wide (3:4 tall) while its `.inner` flips `rotateY(0deg) → 90deg → 180deg`, the two motions starting at the same instant; the other eight cards dim and blur and stop accepting taps. The card holds at the centre for ~1.1s showing the drawn mode's label, then returns to its slot while the dim backdrop fades. The slot then stays face-up with a completed state, and only then does the command dispatch `quiz.tap` and open that mode's round. Under `prefers-reduced-motion: reduce` the flight and flip are skipped: the card flips in place and the mode opens.
- When at least one concrete mode is checked, the checked concrete modes play in their listed order, repeating until all batches are done.

Lives are session-wide. When they reach 0 the whole quiz ends, except where a mode's rule below says it only ends that mode (the mode then ends and the quiz continues with remaining lives). `生命: 無限` means lives never reach 0.

When `時間` is on, a countdown bar sits at the top of the round screen while playing (`phase === 'round' && !round.done`), draining from 100% to 0% with the same track/tokens as the reading progress bar and hiding automatically when the round or game ends. Per-mode rules below decide whether a timeout fails one item, ends the mode, and whether a correct action resets the bar. Character-input and kana-grid modes (`拼字／打亂重組`, `猜假名`, `迷你填字`, `缺字填空`, `迴轉壽司`, `尋字迷宮`, `單字貪食蛇`, `五十音劊子手`) strip placeholder/punctuation symbols (`answerKana`, e.g. `…メートル` → `めーとる`) from their target inputs.

#### Modes

1. `選擇題` — mixed prompt/answer faces (中文↔日語, 日語↔平假名, etc.), 5 choices. Correct: the picked choice is marked with a `✓` icon and the next question follows after ~0.5s (no 正確 text). Wrong tap: loses a life, records the mistake, marks that button with a red `✗` icon and red border, and disables only that button while keeping `phase === 'ask'` so the player can immediately retry another option (no 3s auto-advance). Timeout on a timed round still loses a life and moves on. The mark sits in an absolutely positioned slot at the right of the button, so the choice label never moves.
2. `翻卡配對` — a 24-card matrix of 3D cards, a fixed 4 columns × 6 rows (12 pairs; topped up from `poolFaces` or padded when the batch has fewer than 12 words). The round opens with a staggered all-face-up deal: every card flips open in a wave and a 3s peek bar above the board counts down. The peek is rule-significant (kept at 3s under reduced motion, only the flip motion shortens); taps are ignored and the quiz countdown is held during it. When the bar finishes the cards flip back face-down in a reverse wave and play — and the countdown — start. During play a card is face-down with `?` visible and its text face hidden by `backface-visibility`; tapping flips it. Two open cards are one attempt. A match keeps both faces open and marks them paired. A mismatch keeps both faces open for ~1s (taps are ignored during the hold) so the player can read them, then the view dispatches `quiz.resolve` and they flip back to `?`. Pairs may mix 日語/中文/平假名 (the same word's two faces). A correct pair resets the countdown; pressing the 10s `提示` button triggers a collective 3s peek of all unmatched cards before flipping them back down; timeout ends the mode immediately.
3. `消除下落` — 5×5 board of word faces that may repeat; select adjacent (4-neighbour) same-word cards, 3+ clears. The board always starts with, and is refilled to have, at least one real connected 3+ group by canonical word id (漢字/假名/中文 aliases of the same entry all share that id). When a fill or gravity refill would have no natural group, the freshly dealt cells are reshuffled (survivors keep their place) a bounded number of times until one appears; only if that still fails is a 3-cell group planted at a random position and a random legal shape (horizontal, vertical, or a small L) — never a fixed top-left triple. A legal partial path (each step adjacent and same word) never costs a life. An illegal extension — a non-adjacent cell of the same word, or a neighbouring different word — resets selection and combo without deducting a life. Tapping a different group's start (different word, non-adjacent) just re-selects. The opening deal drops the tiles in with a column stagger and a bounce/settle, a clear pops the matched tiles before gravity, and new tiles fall in from above; 4+ scores a bonus and consecutive clears combo. The round ends after `Math.max(10, Math.min(20, faces.length))` cleared groups (10–20 clears scaling with batch size, not tiles), stopping the countdown on completion. The opening drop-in is untimed (the countdown starts when it settles). A clear resets the countdown; timeout fails the round. A short hint line explains that 日文/中文/假名 of the same word all count and shows the target group count; there is no skip control.
4. `路徑連接` — 8 rows × 5 columns (40 cells, 20 pairs); each word appears an even number of times across 日語/中文/平假名. Tap two cards; same word plus a path of at most 2 turns through cleared cells clears them. Uncleared cards keep a visible surface and border (light and dark); cleared holes are transparent with no border. The board uses `repeat(5, minmax(0, 1fr))` columns and wraps long words so it never overflows the panel. The winning path is drawn with a measured SVG polyline that tracks cell centres after resize, held ~0.7s, faded out, then the pair clears (`quiz.resolve`); a wrong attempt (mismatch or blocked path) costs a life and both cards flash; a correct pair resets the countdown; timeout or lives 0 ends the mode. The opening board and every post-clear board keep at least one legal move; when none remains the remaining cards are reshuffled (cleared holes stay) until a move exists, or a rare unsolvable leftover is left in place.
5. `Boss 戰` — a boss HP bar, questions below (5-choice). Correct answers damage the boss (a streak of 3+ crits ×2) and reset the question countdown; wrong taps lose a life, record the mistake, never raise HP, mark the picked choice with `✗`, and disable only that button for immediate retry (`phase === 'ask'`). Every third question applies a fair `短時` modifier that trims the countdown by one second. Boss HP 0 is victory; lives 0 is defeat. The picked choice shows only an icon — `✓` for correct, `✗` with a red border for wrong — in an absolutely positioned slot at the right of the button, so the label never shifts when the mark appears. There is no `正確`/`錯誤` text and no `確定` step on click; a correct answer advances after ~0.5s and a timeout moves on.
6. `記憶順序` — each group is three words (any partial remainder at the end of a batch, such as 1 remaining word out of 10, is padded to 3 cards using random distinct words from the same batch). The round opens with a single face-down pile of three cards at the bottom; tapping it deals three stacked cards one after another with a decoupled GPU flight (`translate3d`/`scale`/`rotate` from the measured pile stack rect) and in-flight 3D flip (`rotateY(180deg) → 0deg`) into stationary recessed slots 1 → 2 → 3 (`memory-deal.js`) while smoothly fading out each dealt pile card inside a fixed-height `.memory-dock`. Once all three are placed, a 3-second countdown holds while the three words stay readable, then all three cards flip face-down in place in sequence before revealing six 中文 options (the three correct meanings plus distractors). The player places one option into slot 1, the next into slot 2, and the third into slot 3; the first two do not submit. On the third placement all three are graded together, waiting smoothly for the final card flip (`CHECK_FLIP_DELAY_MS`) before flipping to show right/wrong while keeping the option grid locked cleanly without layout collapse. After the check panel, the round advances to the next group even on a wrong group (after losing a life and recording the missed group's words). The clock is held through the pile, tap, deal, 3s countdown, and flip-down, starting only when the options are interactable; a timeout fails the group. The three card faces may mix 日語 and 平假名, and the options are 中文 meanings plus distractors. No `記住了` button.
7. `拼字／打亂重組` — one scrambled word at a time; the kana is split and padded with random distractor kana to exactly 8 tiles (a word longer than 8 keeps all its characters with no distractors). Tap tiles to build the reading, tap a placed tile to take it back. Correct resets the countdown; wrong or timeout costs a life and shows the correct spelling before `確定`.
8. `快速反應` — all words in play, 6 cards on screen. The top prompt and the option cards always use different faces (e.g. prompt 中文, options 日語/平假名) so it is never a same-language match; the language is a small label and the big prompt is just the word (no leading `:`/`：` separator). Option texts are unique, so exactly one card is correct. Correct: card disappears, a new one fills in, combo +1, countdown resets, and any wrong-card flash is cleared. Wrong: lose a life, combo resets, the tapped card flashes, and the same board stays until a correct hit. All words hit clears the mode; lives 0 or timeout fails it.
9. `雙欄對決` — left column 中文/平假名, right column 日語/平假名, both shuffled. Click one left then one right to pair. Correct: both disappear, combo +1, countdown resets. Wrong: both flash, lose a life, combo resets. All paired clears; timeout ends the mode (paired items count).
10. `極速是非` — a central Japanese word + one Chinese meaning that is randomly a true or false pairing. Right swipe / the `⭕` button and left swipe / the `❌` button judge it; the two buttons are icon-only (accessible names 正確配對 / 錯誤配對, also named by the caption above the card) and share the same resolved guard as the swipe, so one question fires once. A wrong pairing's Chinese must be a genuinely different canonical word. Correct: the card and only the chosen button (`❌` when `state.chosen === false`, `⭕` when `state.chosen === true`) take the highlight border, then after ~0.5s the next question appears. Wrong: lose a life, the card gets a red border and red text and so does the pressed button, and after ~3s the next question appears (no `確定` and no `正確答案` line).
11. `找出內鬼` — `faces.length` questions of four 日文＋中文 groups, three correct and one mismatched. Tap the odd one out. The groups are a single-column list (one per row, Japanese left / Chinese right) so they stay readable on a phone; there is no 2×2 grid. Wrong taps lose a life, mark that row with `✗` and disable it for retry; timeout reveals the correct Chinese, then `確定`.
12. `缺字填空` — `faces.length` questions showing a Chinese meaning plus a reading with one grapheme removed; choose the missing grapheme from eight unique kana options. Wrong picks lose a life, mark the tile with `✗`, and disable it for retry; timeout reveals and advances via `確定`.
13. `猜假名` — `faces.length` rounds of Wordle over 4–5 kana readings (no Chinese clue, symbol-free `inputKana`). Uses the shared 5-column 50-on `KanaPad` (`src/components/KanaPad.vue` + `kana-pad.js`) with a right-hand mode rail (`切換片假名`/`切換平假名`, `清音`, `濁音`, `切換小寫`) and `ー` + answer extras appended below, plus physical keyboard input normalized via `toHiragana`. Exhausting guesses or timing out triggers `reveal` + `確定` and advances.
14. `迷你填字` — 1–3 connected crosswords (`Math.min(3, Math.max(1, Math.ceil(faces.length / 6)))`, preferring unused words per board) generated from 4–6 symbol-free words that share kana. Never uses a countdown timer even when `時間` is configured. Tap a cell for its Chinese hint and fill it from the shared 5-column 50-on `KanaPad`; typing does not highlight cells green. Pressing `提交` checks completion and displays only `成功` or `失敗` (never `正確`/`錯誤`). Pressing the 10s `提示` button highlights currently correctly-filled cells in green (`--game-success-tint` / `--game-success`).
15. `隕石防禦` — up to 3 Japanese meteors (`MAX_ACTIVE = 3`) fall simultaneously along distinct lanes, while a 3×3 grid of up to 9 Chinese cannons sits below (prioritizing upcoming words so cannon positions stay stable as new meteors spawn). The view drives the fall (slower under reduced motion) and stops ticking on unmount. Firing a matching cannon destroys the lowest matching meteor; wrong cannon or landed meteors cost a life and record mistakes; a finite round ends when all words are resolved.
16. `打地鼠` — a 日語/平假名 word target on top, nine holes where one mole of the same face pops up at a time. A mole stays up 1 second then hides for 2 seconds, then the next mole appears in a different hole with a different word/face (never the same hole twice in a row, and the board is never all one text). Both hits and wrong taps progress steps out of `total` (`faces.length`); a correct hit resets both the internal `剩餘 X 秒` timer (`initialSeconds`) and the round countdown bar.
17. `去漢字盲測` — the prompt is only the hiragana reading (katakana transcribed, never invented); pick the Chinese from five choices. Words without a reading are excluded. Correct picks hold ~0.5s then advance; wrong picks lose a life, mark `✗`, and disable that button for immediate retry (`timeout` still reveals `正確答案：…` + `確定`).
18. `單字麻將` — a 羊了個羊-style pile of layered tiles of 漢字/假名/中文 set on an emerald-jade Mahjong baize table (`MahjongScene` Phaser backdrop with subtle woven texture, radial spotlight, corner gold L-ornaments, and triple-clear shimmer). A tile can be tapped into the 7-slot wooden tray (`--mahjong-rack-bg`) only when no tile of a higher layer overlaps it and it is not sandwiched left + right by tiles of its own layer; three tiles of the same canonical word clear with golden lightning arcs and burst FX, and the tray is checked for a triple before the 7-slot limit (a seventh tile that completes a triple clears instead of losing). Matching pairs sitting in the tray glow softly to cue the third tile. The pile is a three-layer pyramid whose odd layers sit over the 2×2 junctions of the layer below, with taller corner piles (a fourth layer) on the top corners: 24 tiles for 3–4 eligible words, 30 for 5–6, 54 for 7 or more, each word appearing in as many whole triples as that needs (three faces per triple). Qualifies with ≥3 漢字/讀音/中文 words. A provable removal order exists by construction: sweep layer by layer from the top, each layer row by row from the left (nothing is left above a tile by then and the leftmost remaining tile of a row is never sandwiched), with the triples dealt along that sweep in an A B C A B C A B C pattern so the tray never holds more than six tiles plus the one that completes a triple. Geometry is in board units and rendered by percentage, so tiles scale with the play area (about 56×73 px at a 358 px play width and 68×88 px at 432 px); every tile draws a 3D bottom+side bevel via layered shadow (`--mahjong-lip` / `--mahjong-side`), higher layers ride a little higher so a covered tile peeks out below the one on top, a removed tile uncovers what it covered in place, and the corner piles settle upward as they empty. The visible tile treatment is 羊了個羊-style without see-through mash: a free (selectable) tile is a solid ivory/slate card (`--mahjong-face`) with a face-type accent top border (日語/平假名/中文) and a strong lift shadow; a covered or sandwiched tile keeps a solid body, is dimmed by one uniform frost veil over its face (its type loses contrast), casts only a small layer shadow, and keeps the darker offset side — no whole-tile opacity, so overlapping glyphs never bleed through each other. Tray tiles use the same card chrome as free tiles. The tray is seven equal slots across the play width. A covered or sandwiched tile ignores a tap. The pile and the wooden tray live together inside one large, clearly visible frame (`.mahjong-frame`: jade baize gradient, `--mahjong-lip` / gold-framed felt chrome, and a card shadow) with the `托盤 n / 7` and remaining-tile caption between them; the frame clips its content (`overflow: hidden`), so no tile, slot, or tile text may overflow the frame at any viewport width, including a phone-width (~480–560px) window.
19. `濁音排雷` — one round is `Math.max(10, faces.length)` questions: kanji + Chinese prompt, four unique readings, one correct; distractors are micro-perturbations never another legitimate alias. A correct answer holds ~0.5s then `quiz.next`; a wrong pick loses a life, marks `✗`, and disables that option for immediate retry (`timeout` still reveals `正確答案：…` + `確定`).
20. `迴轉壽司` — `faces.length` plates moving right-to-left; type the reading (on-screen 4×4 pad, IME kana, or romaji fallback) before it leaves. The `退格` button sits immediately to the right of the typed reading box, and there is no `送出` button. The 4×4 pad stays stable while typing the current plate and only rebuilds when advancing to the next plate. An exact normalised match after typing or backspace consumes the plate automatically; a missed plate costs a life, records the mistake, and advances to the next plate.
21. `找碴讀音` — `faces.length` rounds of six 漢字＋假名＋中文 cards where one reading had a single kana changed; wrong taps lose a life, mark `✗`, and disable that card for retry, while `timeout` reveals + `確定`.
22. `尋字迷宮` — 1–3 rounds (`Math.min(3, Math.max(1, Math.ceil(faces.length / 6)))`) of 7×7 kana grids hiding five words each (preferring unused words across boards); tap start then end.
23. `單字貪食蛇` — `faces.length` words on a persistent 13×17 grid: opens with halved initial distractors (`11–14`), keeps the grid and snake length/position across completed words while inserting the next word's reserved route + `3–5` new distractors (evicting old distractors when space drops below `MIN_OPEN_CELLS = 16`). Eating any correct kana resets the countdown (`clock: 'reset'`). Eating a wrong kana shrinks and respawns after 1s; wall/self-collision loses a life and resets the snake.
24. `五十音劊子手` — `faces.length` words with Chinese clue plus one underline per kana (symbol-free `inputKana`), using a randomised 5×5 (25-key) kana pad guaranteed to contain every kana of the current answer; hits reveal every occurrence, and exhausting `maxWrong` or timing out reveals + `確定` and advances.
25. `太空射擊` (`shooter`) — 5-lane vertical space shooter (`ShooterScene`): Chinese prompt on top, 3–4 alien saucers descending in distinct lanes (`日語`/`平假名`, 1 target + distractors). Move left/right (buttons, lane tap, or arrow/A/D keys) and fire straight up (`Space`/`Enter`/tap); hitting the target saucer advances the wave (`clock: 'reset'`), hitting a wrong saucer removes it and costs a life without ending the wave, blank shots fire harmlessly, and a wave breach costs a life and advances.
26. `極速跑酷` (`runner`) — 3-lane perspective gate runner (`RunnerScene`): alternating Chinese↔Japanese prompts with 3 approaching gates (1 correct + 2 distractors). Switch between the 3 lanes or tap `⚡ 衝刺` to resolve immediately; running through the matching gate boosts (`clock: 'reset'`), while hitting the wrong lane costs a life and advances.
27. `接蘋果` (`catcher`) — 5-lane orchard hiragana apple-catching game (`CatcherScene`): Chinese clue + caught kana progress (`接住讀音：…`); apples carrying hiragana fall across 5 lanes and the player moves left/right to catch the next required kana in order (always guaranteeing a falling apple for the needed kana). Catching the next kana scores and resets the countdown; catching a wrong kana costs a life; completing all words clears the round.
28. `黃金礦工` (`miner`) — underground Gold Miner ore-grabbing game (`MinerScene`): `faces.length` waves of up to 5 staggered gold/gem nuggets (`gold`/`gem`) below a swinging winch pendulum (`-54°` to `+54°`, plus manual left/right nudge, `⛏️ 放鉤！` / `Space`/`Enter`/down-action cast, or direct nugget tap). Casting onto the matching nugget reels it up, awards `$100`+ (`+$20` per streak), and advances (~700ms); casting onto an empty shaft costs no life; hooking a wrong nugget costs a life (`✗` disabled for instant retry; `timeout` reveals + `確定`).
29. `夾娃娃機` (`claw`) — Japanese UFO Catcher crane game (`ClawScene`): `faces.length` waves of up to 5 prize capsules along the cabinet floor while the mechanical claw sweeps back and forth (plus manual left/right nudge and direct capsule tap). Grabbing the matching capsule hoists it (~700ms) and advances; grabbing a wrong slot slips, costs a life, disables that slot (`✗`), and stays playable (`timeout` reveals + `確定`).

Every mode is playable through taps on rendered cards/tiles; there is no `quiz.input` / `quiz.submit` / `quiz.advance` command, and no text `<input>` is rendered in any quiz screen. Quiz interaction commands are `quiz.tap`, `quiz.choose`, `quiz.act` (type/value/index for the newer games), `quiz.confirm`, `quiz.next`, `quiz.resolve`, `quiz.timeout`, `quiz.hintReady`, `quiz.hint`, `quiz.expireStreak`, and `quiz.nextRound`. The quiz does not render `正確`/`錯誤` feedback text; it keeps visual cues (flip, selected state, paired fade, path line, HP/life bars, brief flashes) and, when a reveal is needed, the `正確答案：…` line.

#### Phaser 3 visual stages and FX layer

Visual effects and animated game stages are rendered with **Phaser 3** (`Phaser.CANVAS`, dynamically loaded only when entering `quiz-play`), reading all colours at runtime from the active light/dark CSS tokens:

- **Global FX overlay (`QuizFxOverlay`)**: a transparent full-viewport canvas above `quiz-play` firing radial particle bursts, floating score/combo popups (`+10`, `COMBO ×N`), lightning arcs between matched cards (`翻卡配對`, `雙欄對決`, `路徑連接`), miss sparks, golden pulsing beacons on `提示` activation, a starburst on the 3×3 draw reveal, and confetti/firework fountains on round clear (`本回合完成`) and quiz victory.
- **Dedicated Phaser stages (`PhaserStage`)**: 12 arcade/board modes mount bespoke animated scenes (`Boss 戰` Daruma-oni arena with slash & crit effects, `隕石防禦` cosmos + skyline + energy shield + laser turrets + flaming asteroid, `打地鼠` meadow + 9 burrows + popping moles + toy mallet, `單字貪食蛇` neon grid + shimmering wrap portals + smooth gliding serpent + pulsing food beacon, `迴轉壽司` wooden bar + 60fps scrolling conveyor belt + nigiri plate + steam + chopsticks, `五十音劊子手` night shrine torii + swaying lantern + progressive 6-part samurai, `單字麻將` emerald-jade baize felt table + spotlight + corner gold brackets + triple-clear shimmer, `太空射擊` deep-space starfighter & descending UFO saucers, `極速跑酷` perspective 3-lane track & sprinting hero, `接蘋果` sunny apple orchard & basket-holding catcher, `黃金礦工` underground mine shaft with brass winch & swinging grappling claw, and `夾娃娃機` UFO Catcher cabinet with spotlight & 3-prong claw). Native CJK text and tap controls remain accessible DOM layers aligned with each stage.
- **Reduced motion**: under `prefers-reduced-motion: reduce`, decorative particle counts, camera shakes, and tween durations collapse automatically while preserving rule-significant timers (3s `翻卡配對` peek, 3s `記憶順序` hold countdown, 1s/2s `打地鼠` cadence).

#### Hint button (10s)

Every concrete mode shows an icon-only `BadgeQuestionMark` hint button (`aria-label="提示"`) in the right slot of the `quiz-play` top bar after 10 seconds of continuous actionable time (not wall-clock; `.bar-spacer` keeps the mode title centered when hidden). The hint is not a solver: one press per question/board, and it only highlights, reveals a single reading/kana, or outlines the answer called out below. This hint clock is separate from the quiz countdown and still runs when `時間` is `無限`.

- The clock starts when a question/board becomes actionable and pauses during any hold in which taps do nothing: 翻卡配對's 3s peek and a mismatch hold, 消除下落's opening drop-in and a clear pop, 記憶順序's pile/deal/3s countdown/flip-down and the check flip, 打地鼠's 2s down time (only the mole-up moments count), and every question mode's `correct`/`reveal`/`check` screens.
- It resets on a new question, refill, target, or group — not once per session. That state lives in `round.hint` (`key`, `active`, `available`, `used`) and is recomputed by the command layer after every action; the shell only runs a timer and dispatches `quiz.hintReady`, then a press dispatches `quiz.hint` which stores `round.hintEffect`.
- Per-mode effect: 選擇題 / Boss 戰 / 去漢字盲測 / 濁音排雷 / 缺字填空 / 記憶順序 highlight the correct choice; 翻卡配對 triggers a collective 3s peek of all unmatched cards (`peek`) before flipping them back down; 消除下落 highlights one clearable connected 3+ group; 路徑連接 highlights two connectable cells; 快速反應 highlights the correct card; 雙欄對決 highlights a matching left/right pair; 極速是非 outlines the correct 正確配對/錯誤配對 button; 找出內鬼 and 找碴讀音 highlight the odd card; 拼字 highlights the next tile to place; 猜假名 and 五十音劊子手 reveal + highlight one kana; 迷你填字 highlights currently correctly-filled cells in green (`correct-cells`); 隕石防禦 highlights the correct cannon; 打地鼠 highlights the hole holding the current target; 單字麻將 highlights one free tile; 迴轉壽司 reveals the plate's reading; 尋字迷宮 highlights the next unfound word's cells; 單字貪食蛇 highlights the next food cell; 太空射擊 highlights the target saucer lane; 極速跑酷 highlights the correct lane gate; 接蘋果 shows the next needed kana badge and highlights matching falling apples; 黃金礦工 highlights the target gold/gem nugget; 夾娃娃機 highlights the target prize capsule slot.

`quiz.hintReady` is enabled only while `round.hint.active` is true and neither `available` nor `used`; it sets `available`. `quiz.hint` is enabled only while `available` is true and sets `used`. The button renders only while `round.hint.active && round.hint.available && !round.hint.used`, so it never appears during a held clock or reveal and a press applies once per question/board.

#### Quiz completion & HUD

During a round, the top bar displays `<mode> <N>%` (integer completion percentage computed by `roundProgress`, `隨機模式` during draw, and `測驗結算` at the end). Below the bar, `.quiz-round-head` shows `剩<N>回合`, `生命`, `分數`, and `連擊` pill badges. The `連擊` streak resets to `0` (and disappears from the HUD) after 3 seconds (`STREAK_DECAY_MS`) of actionable inactivity via `quiz.expireStreak`, pausing while the player cannot act (deals, peeks, holds, reveals). When lives run out, or when every batch finishes, the run ends on the `quiz-play` settlement screen (`測驗結算`): a score-tier emoji (`pickAccuracyEmoji`), `正確率 <N>%` (`accuracyPercent`), the final score, a deduplicated list of missed words (`run.mistakes` showing Japanese, reading, Chinese, lesson number, and miss count, or a clean all-clear badge when empty), and a `返回主頁` control. Between rounds a short panel shows the round's score-tier emoji, `正確率 <N>%`, the round score, and a `下一回合` control. Tier emojis (`ACCURACY_EMOJIS` by 10% floor bucket from `0%` to `100%`): `0%` (`💀 ☠️ 😭 🥲 🫠`), `10%` (`😭 😢 😿 🥺 🫥`), `20%` (`😔 😞 😩 😫 😮‍💨`), `30%` (`😕 😟 🙁 😬 😓`), `40%` (`😐 😶 😑 🫤 🤔`), `50%` (`🙂 😊 😌 🌱 ✨`), `60%` (`😁 😄 😃 🌟 ⭐`), `70%` (`🤩 😎 🔥 💪 🚀`), `80%` (`😍 🥰 💖 💯 🎯`), `90%` (`🥳 🎊 🎉 🏅 🏆`), `100%` (`🎉 🥳 🎊 🎆 🎇 🏆 🥇 👑 💐 🎁 ✨ 🌈 🪅 🎈 🤩 🙌 👏 💖 ❤️‍🔥 💯`).

## Completion

Card mode only. `完成`, or a forward swipe on the last card, replaces the study body with:

- One emoji, drawn once when the panel mounts, chosen from `🙇‍♂️`, `🙇`, or `🙇‍♀️`.
- `恭喜，你已經做完了練習。`
- `返回主頁`, 60px, runs `nav.go` to `home`.

There is no score, no bar, and no 錯誤的單詞 list. The quiz page has no completion screen.

## Readings

Ruby aligns `japanese` across `kanji`. `kanji` has no per-character alignment to `japanese`.

1. When `kanji` is `null`, render `japanese` with no ruby.
2. Treat katakana inside `kanji` as hiragana only while aligning. Render katakana as katakana.
3. Walk left to right. A kana character on `kanji` (including `ー`) that equals the next character of `japanese` is okurigana and is rendered with no ruby.
4. A run of kanji takes the reading up to the next okurigana; that slice is the `rt`.
5. When the strings do not align, show the full `japanese` above the whole `kanji`. Do not invent a misaligned ruby.

Tests cover `私/わたし`, `違います/ちがいます`, and a `kanji: null` entry that renders `これ` with no ruby. The pure aligner also covers `置く/おく`, `勉強する/べんきょうする`, and `コピーする/コピーする` as alignment cases. Those three are not a requirement that the product files contain them.

## Motion

Match these invariants:

- Viewport meta pins scale (`maximum-scale=1, user-scalable=no`). `html` and `body` use `touch-action: manipulation`. Gesture surfaces use `touch-action: pan-y`.
- Short screens size to `dvh` (`vh` fallback). Root `overscroll-behavior-y: none`. A non-passive `touchmove` guard cancels only a one-finger vertical drag that the nearest scroll container cannot consume.
- The native vertical scrollbar is hidden. The page draws a 4px thumb. Dropdowns that overflow draw their own thumb. Thumbs are not drawn when the content fits. Under reduced motion they still appear, without a fade.
- System font stack: `Hiragino Sans`, `Noto Sans TC`, `Noto Sans JP`, `sans-serif`. Do not download a CJK webfont.
- Controls are 36px with a 10px radius, except the sizes named on each screen. Settings rows are 52px.
- Top bars pin to the viewport on the column colour. Icons are Lucide, inlined: `ArrowLeft`, `BadgeQuestionMark`, `Grip`, `RotateCw`, `Settings`, `List`, `Search`, `X`, `ChevronLeft`, `ChevronRight`, `Moon`, `Sun`. No icon font and no CDN.
- A pressed button scales down slightly. Dropdown rows tint instead of scaling. Paging tracks the finger 1:1 and finishes as one flat horizontal slide, about 190ms (`--ease-slide`), decelerating, no overshoot, no second slide. Screen changes take about 220ms.
- The page never scrolls sideways (`overflow-x: clip`).
- Under `prefers-reduced-motion: reduce`, the gradient is still, drags are invisible, swipes change the item immediately, card flips are instant, whiteboard drawings appear complete without step timers, and screen changes are a short fade.

## Saved settings

localStorage key `study-minna-no-nihongo-vocabulary-basic-settings`:

| Field | Default |
|---|---|
| Lesson numbers for `words` and for `card` | `[]` each |
| `card` direction | `jp-zh` |
| 顯示平假名注音 for `words` and for `card` | on |
| 顯示例句 | on |
| 不顯示動畫 for `words` | off |
| 一開始顯示讀音 | on |
| 只顯示平假名 for `card` | off |

Unknown fields are dropped on load. Invalid JSON resets the whole object to the defaults. A missing field uses the default. Theme uses `study-minna-no-nihongo-vocabulary-basic-theme` and is not inside this object. Search text, the in-run index, and the shuffle order are not stored.

The quiz setup is stored separately under localStorage `study-minna-no-nihongo-vocabulary-basic-quiz`, with these defaults:

| Field | Default |
|---|---|
| `lessons` | `[]` |
| `count` | `all` |
| `modes` | `[]` (means every concrete mode) |
| `random` | off |
| `lives` | `infinite` |
| `time` | `infinite` |

Unknown quiz fields are dropped on load and invalid values fall back to the default, the same as the word/card settings object.

## Storage migration

The storage keys were renamed from the earlier `words-*` names. The adapters
copy the old value over on first read/write and then remove the old key, so an
existing user keeps their settings, theme, and cached lessons. The exact rules
are in [`architecture.md`](architecture.md) → Storage migration; in brief:

- localStorage `words-settings` → `study-minna-no-nihongo-vocabulary-basic-settings`, and `words-theme` → `study-minna-no-nihongo-vocabulary-basic-theme`. On load, when the new key is missing the old value is copied and the old key is removed; when both exist the new value wins and the old key is dropped. `save` writes only the new key. A failed read/write leaves the old key in place.
- IndexedDB `words-dict` → `study-minna-no-nihongo-vocabulary-basic-dict` (store `lists`). On first open, records are copied from the old database when the new store is empty; existing new data is kept; and the old database is deleted after a successful copy (or when it was empty). A failed copy leaves the old database for a later retry.

## Build

`npm run build` writes `output/`. `base` is `/study-minna-no-nihongo-vocabulary-basic/`. `npm run dev` and `npm run preview` serve that subpath (`/` redirects to it). Asset and archive URLs are prefixed with the base. The runtime fetches `dict/vol.bin` against `document.baseURI`. The shipped manifest has 50 lessons, so the production build publishes that archive.

The document title is `大家の單詞`, and `index.html` declares the site's logo as icons derived from `docs/img/logo.jpg`: `docs/img/favicon.ico` (16, 32 and 48px), `docs/img/favicon-32.png`, `docs/img/favicon-192.png` and `docs/img/apple-touch-icon.png` (180px), with `docs/img/logo-512.png` kept as the 512px copy of the same artwork. `index.html` references them with relative paths, so Vite hashes each file into `output/assets/` and prefixes it with the base; no root-absolute `/favicon.ico` and no third-party icon host.

`predev`, `pretest`, and `prebuild` run `node scripts/write-sha256.mjs --check` only. The check hashes `vol/lesson_*.json` and validates every entry's `drawing` payload. A build needs no network. `output/` is gitignored. `output/dict/vol.bin` contains 50 lesson entries.

## Out of scope

A text-input kana keyboard (the quiz is tap-driven), audio recordings, user accounts, a backend, or an in-app model call. `image` stays undrawn while every value is `null`.

## Analytics

`src/config/analytics.js` exports `GTM_ID` (`GTM-TWMLJCSK`) and `GA4_ID` (`G-JS25JWJVT2`). An empty string, or a string that is not a valid container (`GTM-` plus 4 to 12 letters or digits) or measurement id (`G-` plus 6 to 20 letters or digits), disables that script. Analytics loading and screen tracking are skipped automatically on `localhost` and `127.0.0.1`. The settings screens have neither field, `study-minna-no-nihongo-vocabulary-basic-settings` has no `analytics` section, and a stray `analytics` key is dropped on load like any other unknown field.

While an ID is disabled (or on localhost), its script is not added to the page.

When enabled, `src/analytics/gtm.js` loads one `dataLayer`, one async `gtm.js` for the container, and `gtag.js` with `send_page_view: false` for the measurement id. There is no `<noscript>` iframe. A container is not loaded twice.

The browser URL never changes. Screen changes are reported, not routed. Every screen change pushes `{ event: 'page_view', screen_name, page_title, page_location }` and, from the first screen after the landing, sends the same payload through `gtag('event', 'page_view', …)`. `loading` and the first `home` send no second page view; the container's own landing view covers them. A later return to `home` does send one. Turning a word or a card pushes nothing.

`screen_name` is the screen id. `page_title` is `大家の單詞` on `home`, and `<screen title> · 大家の單詞` on every other screen. Screen titles, in screen order: 載入中, 主頁, 詞彙, 單詞, 單詞目錄, 字形對照, 練習, 測驗, 測驗, 設定 (`quiz` and `quiz-play` share the `測驗` title). `page_location` is the page URL plus `#/<screen>`. Only those fields leave the page: no answer, typed input, lesson, or score.

Pure rules live in `src/analytics/page-view.js`. `src/main.js` reads the config and watches `session.screen`. No `.vue` file mentions the IDs.
