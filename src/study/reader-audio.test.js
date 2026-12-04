import { describe, expect, it } from 'vitest'
import { audioState, sentenceAudioTarget, wordAudioTarget } from './reader-audio.js'

describe('reader-audio helpers', () => {
  it('builds wordAudioTarget with stable slot id, displayWord, and reading', () => {
    const slot = {
      at: 3,
      entry: {
        lesson: 1,
        displayWord: '私',
        japanese: 'わたし',
      },
    }
    expect(wordAudioTarget(slot)).toEqual({
      target: 'word:3',
      lesson: 1,
      text: '私',
      reading: 'わたし',
    })
  })

  it('builds sentenceAudioTarget with stable slot/sentence id and empty reading', () => {
    const slot = {
      at: 3,
      entry: { lesson: 2 },
    }
    const sentence = { japanese: 'これは本です。', chinese: '這是書。' }
    expect(sentenceAudioTarget(slot, sentence, 4)).toEqual({
      target: 'sentence:3:4',
      lesson: 2,
      text: 'これは本です。',
      reading: '',
    })
  })

  it('reads transient audioState safely', () => {
    const states = { 'word:3': 'playing', 'sentence:3:0': 'downloading' }
    expect(audioState(states, 'word:3')).toBe('playing')
    expect(audioState(states, 'sentence:3:0')).toBe('downloading')
    expect(audioState(states, 'word:9')).toBeNull()
    expect(audioState(null, 'word:3')).toBeNull()
  })
})
