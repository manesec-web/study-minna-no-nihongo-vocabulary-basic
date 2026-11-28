import { describe, expect, it } from 'vitest'
import { CONCRETE_MODES } from './modes.js'
import { act, createRound } from './engine.js'
import { recordMistakes, roundProgress, roundsRemaining } from './progress.js'

const WORDS = [
  { japanese: 'たべます', kanji: '食べます', chinese: '吃' },
  { japanese: 'のみます', kanji: '飲みます', chinese: '喝' },
  { japanese: 'かいます', kanji: '買います', chinese: '買' },
  { japanese: 'いきます', kanji: '行きます', chinese: '去' },
  { japanese: 'かお', kanji: '顔', chinese: '臉' },
  { japanese: 'おかね', kanji: 'お金', chinese: '錢' },
  { japanese: 'かみ', kanji: '髪', chinese: '頭髮' },
  { japanese: 'ねこ', kanji: '猫', chinese: '貓' },
  { japanese: 'いぬ', kanji: '犬', chinese: '狗' },
  { japanese: 'みみ', kanji: '耳', chinese: '耳朵' },
  { japanese: 'あした', kanji: '明日', chinese: '明天' },
  { japanese: 'きょう', kanji: '今日', chinese: '今天' },
  { japanese: 'きのう', kanji: '昨日', chinese: '昨天' },
]

const LIB = {
  getVols: (lesson) => (lesson === 1 ? WORDS : []),
  entry: ({ lesson, index }) => (lesson === 1 ? WORDS[index] ?? null : null),
}

function refs(n) {
  return Array.from({ length: n }, (_v, index) => ({ lesson: 1, index }))
}

describe('quiz progress and mistakes', () => {
  it('computes roundsRemaining accurately across multi-round runs', () => {
    expect(roundsRemaining(null)).toBe(0)
    expect(roundsRemaining({ batches: [[], [], []], roundIndex: 0 })).toBe(3)
    expect(roundsRemaining({ batches: [[], [], []], roundIndex: 2 })).toBe(1)
    expect(roundsRemaining({ batches: [[], [], []], roundIndex: 3 })).toBe(0)
  })

  it('computes integer 0..99 progress mid-round and 100 on clear for all 24 modes', () => {
    for (const mode of CONCRETE_MODES) {
      const round = createRound(mode, refs(13), LIB, refs(13), () => 0.3, 0)
      const pct = roundProgress(round)
      expect(Number.isInteger(pct), `${mode} integer`).toBe(true)
      expect(pct, `${mode} start`).toBe(0)

      round.done = true
      round.cleared = true
      expect(roundProgress(round), `${mode} done`).toBe(100)
    }
  })

  it('tracks falling progress as integer percentages without decimals (e.g. 3/13 -> 23%)', () => {
    const round = createRound('falling', refs(13), LIB, refs(13), () => 0.2, 0)
    expect(roundProgress(round)).toBe(0)
    for (let i = 0; i < 3; i += 1) {
      const correct = round.state.cannons.findIndex((c) => c.word === round.state.meteor.word)
      act(round, { type: 'shoot', index: correct })
    }
    expect(roundProgress(round)).toBe(23)
  })

  it('records and deduplicates missed words with counts', () => {
    const run = { mistakes: [] }
    const faceA = { ref: { lesson: 1, index: 0 }, jp: '食べます', kana: 'たべます', zh: '吃' }
    const faceB = { ref: { lesson: 1, index: 1 }, jp: '飲みます', kana: 'のみます', zh: '喝' }
    recordMistakes(run, [faceA, null, undefined])
    recordMistakes(run, [faceA, faceB])
    expect(run.mistakes).toEqual([
      { ref: { lesson: 1, index: 0 }, jp: '食べます', kana: 'たべます', zh: '吃', count: 2 },
      { ref: { lesson: 1, index: 1 }, jp: '飲みます', kana: 'のみます', zh: '喝', count: 1 },
    ])
  })
})
