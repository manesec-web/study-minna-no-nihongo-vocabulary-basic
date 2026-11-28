// Bridge between the CSS tokens (src/styles/app.css) and Phaser. Phaser draws
// with numeric colours, but this site never writes a colour literal outside
// app.css, so every scene reads its colours from the computed custom
// properties at create time and follows the active light/dark theme.

const TRANSPARENT = { css: 'transparent', hex: 0x000000, alpha: 0 }

// Parse one CSS colour token (a `#` hex string or a functional colour string)
// into `{ css, hex, alpha }`. Anything unreadable falls back to transparent.
export function parseCssColor(raw, fallback = TRANSPARENT) {
  const text = String(raw ?? '').trim()
  if (text === '') return fallback
  if (text.charCodeAt(0) === 35) {
    let digits = text.slice(1)
    if (digits.length === 3 || digits.length === 4) {
      digits = Array.from(digits)
        .map((ch) => ch + ch)
        .join('')
    }
    if (digits.length !== 6 && digits.length !== 8) return fallback
    const hex = parseInt(digits.slice(0, 6), 16)
    if (Number.isNaN(hex)) return fallback
    const alpha = digits.length === 8 ? parseInt(digits.slice(6), 16) / 255 : 1
    return { css: text, hex, alpha: Number.isNaN(alpha) ? 1 : alpha }
  }
  const numbers = text.match(/\d*\.?\d+/g)
  if (!numbers || numbers.length < 3) return fallback
  const [r, g, b] = numbers.slice(0, 3).map((n) => Math.min(255, Math.max(0, Math.round(Number(n)))))
  const alpha = numbers.length >= 4 ? Math.min(1, Math.max(0, Number(numbers[3]))) : 1
  return { css: text, hex: (r << 16) | (g << 8) | b, alpha }
}

// Every custom property a Phaser scene may read. The object key is the
// camelCase name without the leading dashes (`--game-stage-deep` → `gameStageDeep`).
export const PALETTE_TOKENS = [
  '--ink',
  '--ink-soft',
  '--muted',
  '--column',
  '--surface',
  '--surface-strong',
  '--line',
  '--accent',
  '--accent-ink',
  '--accent-tint',
  '--highlight',
  '--note',
  '--error',
  '--tint',
  '--track',
  '--progress-from',
  '--progress-to',
  '--mahjong-side',
  '--mahjong-felt',
  '--mahjong-felt-deep',
  '--mahjong-face',
  '--mahjong-lip',
  '--mahjong-rack-bg',
  '--mahjong-rack-slot',
  '--mahjong-veil',
  '--mahjong-blocked-ink',
  '--game-stage-bg',
  '--game-stage-deep',
  '--game-stage-mid',
  '--game-stage-border',
  '--game-gold',
  '--game-gold-tint',
  '--game-success',
  '--game-success-tint',
  '--game-danger-tint',
  '--game-fire',
  '--game-meadow',
  '--game-meadow-deep',
  '--game-burrow',
  '--game-burrow-rim',
  '--game-mole',
  '--game-mole-belly',
  '--game-wood',
  '--game-wood-dark',
  '--game-belt',
  '--game-plate-rim',
  '--game-card-shine',
  '--game-tile-bevel',
]

export function tokenKey(name) {
  return name.replace(/^--/, '').replace(/-([a-z])/g, (_all, ch) => ch.toUpperCase())
}

// Read the active theme's tokens. Outside a browser (SSR, unit tests) every
// entry is transparent so a caller never has to branch.
export function readGamePalette(root) {
  const element = root ?? (typeof document !== 'undefined' ? document.documentElement : null)
  const style =
    element && typeof getComputedStyle === 'function' ? getComputedStyle(element) : null
  const palette = {}
  for (const name of PALETTE_TOKENS) {
    palette[tokenKey(name)] = parseCssColor(style ? style.getPropertyValue(name) : '')
  }
  return palette
}

// A lighter / darker variant of a numeric colour, for the shading Phaser draws
// by hand. `amount` is -1..1 (towards black .. towards white).
export function shade(hex, amount) {
  const r = (hex >> 16) & 255
  const g = (hex >> 8) & 255
  const b = hex & 255
  const mix = (c) => {
    const target = amount >= 0 ? 255 : 0
    return Math.round(c + (target - c) * Math.abs(amount))
  }
  return (mix(r) << 16) | (mix(g) << 8) | mix(b)
}

// Linear blend of two numeric colours; `t` 0 is `a`, 1 is `b`. The canvas
// renderer has no Graphics gradient fill, so scenes build gradients from
// bands of mixed colours.
export function mixColor(a, b, t) {
  const ch = (from, to) => Math.round(from + (to - from) * t)
  const r = ch((a >> 16) & 255, (b >> 16) & 255)
  const g = ch((a >> 8) & 255, (b >> 8) & 255)
  const bl = ch(a & 255, b & 255)
  return (r << 16) | (g << 8) | bl
}
