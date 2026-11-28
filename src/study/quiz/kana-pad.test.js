import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import KanaPad from '../../components/KanaPad.vue'
import { act, createRound } from './engine.js'
import {
  buildGojuonGrid,
  GOJUON_PLAIN_ROWS,
  isPadChar,
  layerForChar,
  modeButtons,
  SPECIAL_SYMBOLS,
  toKatakana,
} from './kana-pad.js'

const WORDS = [
  { japanese: 'たべます', kanji: '食べます', chinese: '吃' },
  { japanese: 'のみます', kanji: '飲みます', chinese: '喝' },
  { japanese: 'かいます', kanji: '買います', chinese: '買' },
  { japanese: 'いきます', kanji: '行きます', chinese: '去' },
  { japanese: 'かお', kanji: '顔', chinese: '臉' },
  { japanese: 'おかね', kanji: 'お金', chinese: '錢' },
]
const LIB = {
  getVols: (lesson) => (lesson === 1 ? WORDS : []),
  entry: ({ lesson, index }) => (lesson === 1 ? WORDS[index] ?? null : null),
}
const REFS = WORDS.map((_v, index) => ({ lesson: 1, index }))
const zeroRandom = () => 0

describe('kana-pad gojuon keyboard layout', () => {
  it('orders plain rows in 5-column gojuon with や/わ spacers and appended symbols', () => {
    expect(GOJUON_PLAIN_ROWS[0]).toEqual(['あ', 'い', 'う', 'え', 'お'])
    expect(GOJUON_PLAIN_ROWS[1]).toEqual(['か', 'き', 'く', 'け', 'こ'])
    expect(GOJUON_PLAIN_ROWS[7]).toEqual(['や', null, 'ゆ', null, 'よ'])
    expect(GOJUON_PLAIN_ROWS[9]).toEqual(['わ', null, 'を', null, 'ん'])

    const grid = buildGojuonGrid()
    const first10Keys = grid.filter((c) => c.kind === 'key').slice(0, 10).map((c) => c.label)
    expect(first10Keys).toEqual(['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'け', 'こ'])
    expect(grid.filter((c) => c.kind === 'spacer').length).toBe(4)
    expect(grid.filter((c) => c.isSymbol).map((c) => c.label)).toEqual(SPECIAL_SYMBOLS)
  })

  it('switches labels to katakana while keeping hiragana values and leaving symbols unchanged', () => {
    expect(toKatakana('あいうえおー～')).toBe('アイウエオー～')

    const plainKata = buildGojuonGrid({ script: 'kata', layer: 'plain' })
    const first10 = plainKata.filter((c) => c.kind === 'key').slice(0, 10)
    expect(first10.map((c) => c.label)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ'])
    expect(first10.map((c) => c.value)).toEqual(['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'け', 'こ'])
    expect(plainKata.filter((c) => c.isSymbol).map((c) => c.label)).toEqual(SPECIAL_SYMBOLS)

    const voicedKata = buildGojuonGrid({ script: 'kata', layer: 'voiced' })
    expect(voicedKata.filter((c) => !c.isSymbol && c.kind === 'key').slice(0, 5).map((c) => c.label)).toEqual([
      'ガ', 'ギ', 'グ', 'ゲ', 'ゴ',
    ])

    const smallKata = buildGojuonGrid({ script: 'kata', layer: 'small' })
    expect(smallKata.filter((c) => c.kind === 'key').slice(0, 6).map((c) => c.label)).toEqual([
      'ァ', 'ィ', 'ゥ', 'ェ', 'ォ', 'ッ',
    ])
  })

  it('supports voiced and small kana layers cleanly', () => {
    const voiced = buildGojuonGrid({ layer: 'voiced' })
    expect(voiced.filter((c) => !c.isSymbol && c.kind === 'key').slice(0, 5).map((c) => c.value)).toEqual([
      'が', 'ぎ', 'ぐ', 'げ', 'ご',
    ])

    const small = buildGojuonGrid({ layer: 'small' })
    expect(small.filter((c) => !c.isSymbol && c.kind === 'key').map((c) => c.value)).toEqual([
      'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'っ', 'ゃ', 'ゅ', 'ょ', 'ゎ',
    ])
    expect(small.filter((c) => c.kind === 'spacer').length).toBe(10)
  })

  it('appends rare extraChars at the end without duplicating standard characters', () => {
    const grid = buildGojuonGrid({ extraChars: ['あ', 'ー', '？', '2', '3', '2', 'ア'] })
    const appended = grid.filter((c) => c.isSymbol).map((c) => c.value)
    expect(appended).toEqual([...SPECIAL_SYMBOLS, '？', '2', '3'])
  })

  it('identifies layers and valid pad characters regardless of hiragana/katakana input', () => {
    expect(layerForChar('あ')).toBe('plain')
    expect(layerForChar('ア')).toBe('plain')
    expect(layerForChar('が')).toBe('voiced')
    expect(layerForChar('ガ')).toBe('voiced')
    expect(layerForChar('っ')).toBe('small')
    expect(layerForChar('ッ')).toBe('small')
    expect(layerForChar('ー')).toBe('symbol')
    expect(layerForChar('？')).toBe(null)

    expect(isPadChar('カ')).toBe(true)
    expect(isPadChar('？')).toBe(false)
    expect(isPadChar('？', ['？'])).toBe(true)

    expect(modeButtons('hira').scriptButton.label).toBe('切換片假名')
    expect(modeButtons('kata').scriptButton.label).toBe('切換平假名')
    expect(modeButtons('hira').layerButtons.map((b) => b.label)).toEqual(['清音', '濁音', '切換小寫'])
  })

  it('normalizes katakana input to hiragana in wordle, hangman, and crossword', () => {
    const wordle = createRound('wordle', REFS, LIB, REFS, zeroRandom, 0)
    act(wordle, { type: 'input', value: 'タ' })
    expect(wordle.state.input).toBe('た')

    const hangman = createRound('hangman', REFS, LIB, REFS, zeroRandom, 0)
    const firstTarget = hangman.state.target[0]
    act(hangman, { type: 'input', value: toKatakana(firstTarget) })
    expect(hangman.state.guessed).toContain(firstTarget)

    const crossWords = [
      { japanese: 'どうやって', kanji: null, chinese: '怎樣，如何' },
      { japanese: 'どの', kanji: null, chinese: '哪個' },
      { japanese: 'やめます', kanji: null, chinese: '放棄' },
      { japanese: 'のります', kanji: null, chinese: '搭乘' },
      { japanese: 'てら', kanji: null, chinese: '寺廟' },
      { japanese: 'みち', kanji: '道', chinese: '路' },
    ]
    const crossLib = {
      getVols: () => crossWords,
      entry: ({ index }) => crossWords[index] ?? null,
    }
    const crossRefs = crossWords.map((_v, index) => ({ lesson: 1, index }))
    const crossword = createRound('crossword', crossRefs, crossLib, crossRefs, () => 0.9, 0)
    expect(crossword.state.layout).toBeTruthy()
    let targetCell = null
    for (let row = 0; row < crossword.state.layout.cells.length && !targetCell; row += 1) {
      for (let col = 0; col < crossword.state.layout.cells[row].length; col += 1) {
        const cell = crossword.state.layout.cells[row][col]
        if (cell.char) {
          targetCell = { row, col, char: cell.char }
          break
        }
      }
    }
    expect(targetCell).toBeTruthy()
    act(crossword, { type: 'tap', value: { row: targetCell.row, col: targetCell.col } })
    act(crossword, { type: 'input', value: toKatakana(targetCell.char) })
    expect(crossword.state.layout.cells[targetCell.row][targetCell.col].filled).toBe(targetCell.char)
  })

  it('renders KanaPad component cleanly with 50-on keys and mode switches', async () => {
    const app = createSSRApp(KanaPad, { extraChars: ['？'] })
    const html = await renderToString(app)
    expect(html).toContain('kana-pad-layout')
    expect(html).toContain('wordle-pad kana-pad-grid')
    expect(html).toContain('あ')
    expect(html).toContain('こ')
    expect(html).toContain('ー')
    expect(html).toContain('？')
    expect(html).toContain('切換片假名')
    expect(html).toContain('清音')
    expect(html).toContain('濁音')
    expect(html).toContain('切換小寫')
  })
})
