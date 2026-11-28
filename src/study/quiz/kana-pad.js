// Gojuon (50-on) keyboard layout & mode helpers for kana-input quiz modes.
// Pure module: zero DOM or store dependencies.
import { toHiragana } from '../../dict/ruby.js'

const HIRAGANA_START = 0x3041
const HIRAGANA_END = 0x3096
const KANA_SHIFT = 0x60

export const GOJUON_PLAIN_ROWS = [
  ['あ', 'い', 'う', 'え', 'お'],
  ['か', 'き', 'く', 'け', 'こ'],
  ['さ', 'し', 'す', 'せ', 'そ'],
  ['た', 'ち', 'つ', 'て', 'と'],
  ['な', 'に', 'ぬ', 'ね', 'の'],
  ['は', 'ひ', 'ふ', 'へ', 'ほ'],
  ['ま', 'み', 'む', 'め', 'も'],
  ['や', null, 'ゆ', null, 'よ'],
  ['ら', 'り', 'る', 'れ', 'ろ'],
  ['わ', null, 'を', null, 'ん'],
]

export const GOJUON_VOICED_ROWS = [
  ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'],
  ['だ', 'ぢ', 'づ', 'で', 'ど'],
  ['ば', 'び', 'ぶ', 'べ', 'ぼ'],
  ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
]

export const GOJUON_SMALL_ROWS = [
  ['ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'],
  [null, null, 'っ', null, null],
  ['ゃ', null, 'ゅ', null, 'ょ'],
  ['ゎ', null, null, null, null],
]

export const SPECIAL_SYMBOLS = ['ー', '～', '…', '、', '。']

const PLAIN_SET = new Set(GOJUON_PLAIN_ROWS.flat().filter(Boolean))
const VOICED_SET = new Set(GOJUON_VOICED_ROWS.flat().filter(Boolean))
const SMALL_SET = new Set(GOJUON_SMALL_ROWS.flat().filter(Boolean))
const SYMBOL_SET = new Set(SPECIAL_SYMBOLS)
const ALL_STANDARD_PAD_CHARS = new Set([
  ...PLAIN_SET,
  ...VOICED_SET,
  ...SMALL_SET,
  ...SYMBOL_SET,
])

/** Convert hiragana characters (U+3041..U+3096) to katakana; leave symbols untouched. */
export function toKatakana(text) {
  if (typeof text !== 'string' || text === '') return ''
  return Array.from(text, (char) => {
    const code = char.codePointAt(0)
    if (code >= HIRAGANA_START && code <= HIRAGANA_END) {
      return String.fromCodePoint(code + KANA_SHIFT)
    }
    return char
  }).join('')
}

/** Return which pad layer owns `ch`, or null when outside the standard layout. */
export function layerForChar(ch) {
  if (typeof ch !== 'string' || ch === '') return null
  const normalized = toHiragana(ch)
  if (PLAIN_SET.has(normalized)) return 'plain'
  if (VOICED_SET.has(normalized)) return 'voiced'
  if (SMALL_SET.has(normalized)) return 'small'
  if (SYMBOL_SET.has(normalized)) return 'symbol'
  return null
}

/** Return true if `ch` is represented on the standard gojuon pad or in `extraChars`. */
export function isPadChar(ch, extraChars = []) {
  if (typeof ch !== 'string' || ch === '') return false
  const normalized = toHiragana(ch)
  if (ALL_STANDARD_PAD_CHARS.has(normalized)) return true
  for (const extra of extraChars ?? []) {
    if (typeof extra === 'string' && toHiragana(extra) === normalized) return true
  }
  return false
}

/** Build the ordered cell list for a 5-column gojuon layer plus appended symbols/extras. */
export function buildGojuonGrid({ script = 'hira', layer = 'plain', extraChars = [] } = {}) {
  const rows =
    layer === 'voiced'
      ? GOJUON_VOICED_ROWS
      : layer === 'small'
        ? GOJUON_SMALL_ROWS
        : GOJUON_PLAIN_ROWS
  const isKata = script === 'kata'
  const cells = []

  rows.forEach((row, r) => {
    row.forEach((ch, c) => {
      if (!ch) {
        cells.push({ kind: 'spacer', key: `sp-${r}-${c}` })
        return
      }
      cells.push({
        kind: 'key',
        key: `k-${ch}`,
        value: ch,
        label: isKata ? toKatakana(ch) : ch,
        isSymbol: false,
      })
    })
  })

  const appended = [...SPECIAL_SYMBOLS]
  const seen = new Set(ALL_STANDARD_PAD_CHARS)
  for (const raw of extraChars ?? []) {
    if (typeof raw !== 'string' || !raw) continue
    const ch = toHiragana(raw)
    if (!ch || seen.has(ch)) continue
    seen.add(ch)
    appended.push(ch)
  }

  for (const sym of appended) {
    cells.push({
      kind: 'key',
      key: `s-${sym}`,
      value: sym,
      label: sym,
      isSymbol: true,
    })
  }

  return cells
}

/** Return button descriptors for the right-hand script/layer switch rail. */
export function modeButtons(script = 'hira') {
  const isKata = script === 'kata'
  return {
    scriptButton: {
      id: 'script',
      label: isKata ? '切換平假名' : '切換片假名',
      sample: isKata ? 'あ〜ん' : 'ア〜ン',
      active: isKata,
    },
    layerButtons: [
      { id: 'plain', label: '清音', sample: isKata ? 'ア〜ン' : 'あ〜ん' },
      { id: 'voiced', label: '濁音', sample: isKata ? 'ガ〜ポ' : 'が〜ぽ' },
      { id: 'small', label: '切換小寫', sample: isKata ? 'ァッャ' : 'ぁっゃ' },
    ],
  }
}
