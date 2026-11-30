# Blue theme

Authority for colour. Behavior of the switch is in [`spec.md`](spec.md) → Theme. Every colour the site paints comes from the tokens below. A `.vue` file, a component, or a JS string does not write a hex colour, an `rgb()`, or a raw gradient.

The brand is blue. Light and dark are both blue.

## Token roles

| Token | Role |
|---|---|
| `--ink`, `--ink-soft`, `--muted` | Text, secondary text, quiet text |
| `--column`, `--bg`, `--surface`, `--surface-strong` | Page column and raised surfaces. Light column is cool paper, not warm ivory |
| `--accent`, `--accent-ink` | Primary buttons. `--accent-ink` is the label on `--accent` and must stay readable. Dark theme uses dark ink on a light blue, not white on light blue |
| `--highlight` | The studied word inside an example sentence. A blue-teal, distinct from `--accent` |
| `--note` | Usage notes. Warm, so a note is not another blue |
| `--error`, `--error-strong` | Wrong answers, the disabled 開始 border, search hits in 單詞目錄 |
| `--line` | Hairlines and dividers |
| `--tooltip`, `--tooltip-ink` | Tooltip and toast chips |
| `--tint`, `--tint-strong`, `--track`, `--accent-tint` | Hover, pressed row, switch track, selected-row wash |
| `--thumb`, `--thumb-edge` | Drawn scroll thumbs |
| `--overlay` | Sheet backdrop |
| `--draw-overlay` | Full-screen dim behind the 3×3 隨機抽卡 reveal |
| `--knob` and the `--shadow-*` tokens | Switch knob and elevation |
| `--mahjong-veil`, `--mahjong-blocked-ink`, `--mahjong-side`, `--mahjong-felt`, `--mahjong-felt-deep`, `--mahjong-face`, `--mahjong-lip`, `--mahjong-rack-bg`, `--mahjong-rack-slot` | 單字麻將 jade baize table felt, bright ivory/slate free tile faces, 3D jade bevel lips, uniform frost veil + dimmed ink + muted bevel on blocked tiles, and the wooden 7-slot rack |
| `--shadow-tile` | The small layer shadow that separates a covered 單字麻將 tile from the tiles stacked on it |
| `--game-stage-bg`, `--game-stage-deep`, `--game-stage-mid`, `--game-stage-border` | Framed quiz boards and Phaser stage sky/arena/grid backdrops + borders |
| `--game-gold`, `--game-gold-tint`, `--game-success`, `--game-success-tint`, `--game-danger-tint`, `--game-fire` | Reward/combo/hint gold, match/clear teal, wrong-state wash, and boss/meteor flame accents |
| `--game-meadow`, `--game-meadow-deep`, `--game-burrow`, `--game-burrow-rim`, `--game-mole`, `--game-mole-belly` | 打地鼠 Phaser meadow stripes, dirt burrows, and mole palette |
| `--game-wood`, `--game-wood-dark`, `--game-belt`, `--game-plate-rim` | 迴轉壽司 wooden counter, conveyor belt slats, and ceramic plate rim |
| `--game-card-shine`, `--game-tile-bevel`, `--game-shadow-arcade`, `--game-shadow-glow` | Tactile 3D button bevels, card highlights, and active/hint glow elevation |
| `--board-bg`, `--board-dot`, `--board-border`, `--board-shadow` | Word reader Rough.js whiteboard surface, dot grid, frame border, and elevation |
| `--board-btn-bg`, `--board-btn-hover`, `--board-btn-border`, `--board-btn-ink` | Word reader whiteboard replay icon button |
| `--board-ink`, `--board-guide`, `--board-red`, `--board-blue`, `--board-green`, `--board-amber` | Word reader whiteboard stroke and text colours |
| `--board-fill-yellow`, `--board-fill-blue`, `--board-fill-red`, `--board-fill-green` | Word reader whiteboard hachure fill colours |
| `--progress-from`, `--progress-to` | Loading bar. Blue to cyan |
| `--link-strong` | Text links |
| `--page-background` | The desktop gradient behind the column. Both stops are blue |
| `--grain-opacity`, `--grain-image` | Faint grain over the gradient |
| `--radius`, `--shadow` | Column frame |

`--radius` is `28px` in both themes. Motion easings (`--ease-slide`, `--ease-exit`, `--ease-turn`) are defined in `src/styles/app.css`; they are not colours.

## Light

```css
:root {
  color-scheme: light;
  --ink: #1a2740;
  --ink-soft: #4d5d78;
  --column: #f4f8fc;
  --accent: #1d6adf;
  --accent-ink: #ffffff;
  --highlight: #0b7ea8;
  --note: #9a5b12;
  --error: #dc2626;
  --line: rgba(26, 39, 64, 0.12);
  --surface: #ffffff;
  --surface-strong: #e7eef6;
  --bg: #f4f8fc;
  --muted: #7d8ba3;
  --tooltip: #1a2740;
  --tooltip-ink: #ffffff;
  --radius: 28px;
  --shadow: 0 18px 40px rgba(16, 40, 80, 0.18);
  --tint: rgba(26, 39, 64, 0.06);
  --tint-strong: rgba(26, 39, 64, 0.14);
  --track: rgba(26, 39, 64, 0.1);
  --accent-tint: rgba(29, 106, 223, 0.12);
  --thumb: rgba(26, 39, 64, 0.32);
  --thumb-edge: rgba(255, 255, 255, 0.18);
  --overlay: rgba(10, 22, 48, 0.45);
  --draw-overlay: rgba(8, 16, 32, 0.55);
  --knob: #ffffff;
  --shadow-knob: 0 1px 4px rgba(0, 0, 0, 0.25);
  --shadow-accent: 0 10px 24px rgba(29, 106, 223, 0.28);
  --shadow-card: 0 12px 30px rgba(16, 40, 80, 0.08);
  --shadow-float: 0 16px 34px rgba(16, 40, 80, 0.16);
  --shadow-pop: 0 10px 24px rgba(16, 40, 80, 0.22);
  --shadow-tile: 0 2px 6px rgba(16, 40, 80, 0.14);
  --mahjong-veil: rgba(18, 42, 34, 0.34);
  --mahjong-blocked-ink: rgba(26, 39, 64, 0.42);
  --mahjong-side: #8ea89c;
  --mahjong-felt: #1e6b52;
  --mahjong-felt-deep: #144d3b;
  --mahjong-face: #fffdf7;
  --mahjong-lip: #258563;
  --mahjong-rack-bg: #5a3920;
  --mahjong-rack-slot: rgba(255, 245, 225, 0.22);
  --progress-from: #1d6adf;
  --progress-to: #3db7e8;
  --error-strong: #8a2f3a;
  --link-strong: #1d4ed8;
  --game-stage-bg: #ebf3fb;
  --game-stage-deep: #0e2242;
  --game-stage-mid: #173a6b;
  --game-stage-border: rgba(29, 106, 223, 0.22);
  --game-gold: #d98a18;
  --game-gold-tint: rgba(217, 138, 24, 0.16);
  --game-success: #0d9488;
  --game-success-tint: rgba(13, 148, 136, 0.14);
  --game-danger-tint: rgba(220, 38, 38, 0.12);
  --game-fire: #ea580c;
  --game-meadow: #2f855a;
  --game-meadow-deep: #226344;
  --game-burrow: #5c3d28;
  --game-burrow-rim: #8c5e3c;
  --game-mole: #9b6b43;
  --game-mole-belly: #f3dfc1;
  --game-wood: #b67c46;
  --game-wood-dark: #845429;
  --game-belt: #334155;
  --game-plate-rim: #1d6adf;
  --game-card-shine: rgba(255, 255, 255, 0.65);
  --game-tile-bevel: #c5d6ea;
  --game-shadow-arcade: 0 3px 0 #c5d6ea, 0 8px 16px rgba(16, 40, 80, 0.1);
  --game-shadow-glow: 0 0 0 3px rgba(29, 106, 223, 0.2), 0 8px 20px rgba(29, 106, 223, 0.22);
  --board-bg: #ffffff;
  --board-dot: #e2e8f0;
  --board-border: #e2e8f0;
  --board-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
  --board-btn-bg: rgba(255, 255, 255, 0.9);
  --board-btn-hover: #f1f5f9;
  --board-btn-border: #cbd5e1;
  --board-btn-ink: #475569;
  --board-ink: #1e293b;
  --board-guide: #94a3b8;
  --board-red: #dc2626;
  --board-blue: #2563eb;
  --board-green: #16a34a;
  --board-amber: #d97706;
  --board-fill-yellow: #fef3c7;
  --board-fill-blue: #dbeafe;
  --board-fill-red: #fee2e2;
  --board-fill-green: #dcfce7;
  --grain-opacity: 0.18;
  --grain-image:
    repeating-radial-gradient(circle at 18% 27%, rgba(255, 255, 255, 0.05) 0 1px, transparent 1px 4px),
    repeating-radial-gradient(circle at 72% 64%, rgba(0, 0, 0, 0.04) 0 1px, transparent 1px 5px);
  --page-background:
    radial-gradient(1200px 700px at 15% 10%, #1a4f9c 0%, transparent 60%),
    radial-gradient(900px 600px at 85% 90%, #49b4d8 0%, transparent 65%),
    linear-gradient(160deg, #0d2a52 0%, #164a86 48%, #2f8fbe 100%);
}
```

`index.html` sets `theme-color` to `#0d2a52`.

## Dark

Paint the dark tokens in both of these places, with the same values, so the first frame matches a dark phone before JavaScript runs:

- `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { … } }`
- `:root[data-theme='dark'] { … }`

`:root[data-theme='light']` keeps the light tokens above and needs no extra block.

```css
color-scheme: dark;
--ink: #e7eef8;
--ink-soft: #a9b7cc;
--column: #101a2b;
--accent: #7eb6ff;
--accent-ink: #08111f;
--highlight: #8fd4f0;
--note: #f0b46b;
--error: #ff7070;
--line: rgba(231, 238, 248, 0.14);
--surface: #182436;
--surface-strong: #213044;
--bg: #0b1220;
--muted: #8ea0b8;
--tooltip: #243246;
--tooltip-ink: #e7eef8;
--shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
--tint: rgba(231, 238, 248, 0.07);
--tint-strong: rgba(231, 238, 248, 0.16);
--track: rgba(231, 238, 248, 0.12);
--accent-tint: rgba(126, 182, 255, 0.22);
--thumb: rgba(231, 238, 248, 0.34);
--thumb-edge: rgba(255, 255, 255, 0.14);
--overlay: rgba(4, 8, 16, 0.66);
--draw-overlay: rgba(2, 5, 12, 0.72);
--knob: #e7eef8;
--shadow-knob: 0 1px 4px rgba(0, 0, 0, 0.5);
--shadow-accent: 0 10px 24px rgba(0, 0, 0, 0.45);
--shadow-card: 0 12px 30px rgba(0, 0, 0, 0.45);
--shadow-float: 0 16px 34px rgba(0, 0, 0, 0.5);
--shadow-pop: 0 10px 24px rgba(0, 0, 0, 0.55);
--shadow-tile: 0 2px 6px rgba(0, 0, 0, 0.45);
--mahjong-veil: rgba(6, 14, 24, 0.56);
--mahjong-blocked-ink: rgba(231, 238, 248, 0.46);
--mahjong-side: #14212c;
--mahjong-felt: #123e31;
--mahjong-felt-deep: #0a261e;
--mahjong-face: #223247;
--mahjong-lip: #1b664c;
--mahjong-rack-bg: #332012;
--mahjong-rack-slot: rgba(231, 238, 248, 0.16);
--progress-from: #7eb6ff;
--progress-to: #5ec8e6;
--error-strong: #ff9a9a;
--link-strong: #9ec5ff;
--game-stage-bg: #0f1a2d;
--game-stage-deep: #081120;
--game-stage-mid: #102442;
--game-stage-border: rgba(126, 182, 255, 0.24);
--game-gold: #fbbf24;
--game-gold-tint: rgba(251, 191, 36, 0.2);
--game-success: #2dd4bf;
--game-success-tint: rgba(45, 212, 191, 0.18);
--game-danger-tint: rgba(255, 112, 112, 0.18);
--game-fire: #fb923c;
--game-meadow: #1e4d3a;
--game-meadow-deep: #153628;
--game-burrow: #3a2618;
--game-burrow-rim: #64432a;
--game-mole: #b68356;
--game-mole-belly: #e6cca4;
--game-wood: #7c512c;
--game-wood-dark: #52341b;
--game-belt: #1e293b;
--game-plate-rim: #60a5fa;
--game-card-shine: rgba(231, 238, 248, 0.12);
--game-tile-bevel: #0c1422;
--game-shadow-arcade: 0 3px 0 #0a101d, 0 8px 18px rgba(0, 0, 0, 0.42);
--game-shadow-glow: 0 0 0 3px rgba(126, 182, 255, 0.24), 0 8px 22px rgba(0, 0, 0, 0.5);
--board-bg: #141f31;
--board-dot: rgba(148, 163, 184, 0.22);
--board-border: rgba(231, 238, 248, 0.16);
--board-shadow: 0 6px 24px rgba(0, 0, 0, 0.42);
--board-btn-bg: rgba(24, 36, 54, 0.88);
--board-btn-hover: #24354e;
--board-btn-border: rgba(231, 238, 248, 0.2);
--board-btn-ink: #cbd5e1;
--board-ink: #e2e8f0;
--board-guide: #64748b;
--board-red: #f87171;
--board-blue: #60a5fa;
--board-green: #4ade80;
--board-amber: #fbbf24;
--board-fill-yellow: rgba(251, 191, 36, 0.22);
--board-fill-blue: rgba(96, 165, 250, 0.22);
--board-fill-red: rgba(248, 113, 113, 0.22);
--board-fill-green: rgba(74, 222, 128, 0.22);
--grain-opacity: 0.16;
--page-background:
  radial-gradient(1200px 700px at 15% 10%, #14386e 0%, transparent 60%),
  radial-gradient(900px 600px at 85% 90%, #0e4a5c 0%, transparent 65%),
  linear-gradient(160deg, #070d18 0%, #101c30 48%, #0c3044 100%);
```

`--grain-image` stays the light-theme value. `--radius` stays `28px`.

## Check

A test (`src/styles/color-literal.test.js`) scans `src/**/*.{vue,js,css}` and fails when a colour literal appears outside `src/styles/app.css`. `app.css` holds the tokens in this file plus layout that refers to `var(--…)`.
