import { describe, expect, it, vi } from 'vitest'
import { createTtsPlayer, pickJapaneseVoice, ttsSpeechText } from './audio-player.js'

describe('ttsSpeechText', () => {
  it('prefers the kana reading over kanji when provided', () => {
    expect(ttsSpeechText('私', 'わたし')).toBe('わたし')
    expect(ttsSpeechText('～人', '～じん')).toBe('じん')
    expect(ttsSpeechText('…人', '…にん')).toBe('にん')
  })

  it('falls back to text when reading is empty', () => {
    expect(ttsSpeechText('ありがとう', '')).toBe('ありがとう')
    expect(ttsSpeechText('私は学生です。', '')).toBe('私は学生です。')
  })

  it('cleans placeholder prefixes, parenthetical alternates, and slash variants', () => {
    expect(ttsSpeechText('～本', '～ほん（～ぽん、～ばん）')).toBe('ほん')
    expect(ttsSpeechText('毎年', 'まいとし/まいねん')).toBe('まいとし、まいねん')
    expect(ttsSpeechText('～や～など', '～や～など')).toBe('や、など')
    expect(ttsSpeechText('…歳', '…さい')).toBe('さい')
  })

  it('returns empty string when both inputs are blank', () => {
    expect(ttsSpeechText('', '')).toBe('')
    expect(ttsSpeechText('   ', '  ')).toBe('')
  })
})

describe('pickJapaneseVoice', () => {
  it('prefers local ja-JP voices, then any ja-JP, then ja prefix', () => {
    const remoteJaJp = { lang: 'ja-JP', localService: false, name: 'Remote JP' }
    const localJaJp = { lang: 'ja_JP', localService: true, name: 'Local JP' }
    const localJa = { lang: 'ja', localService: true, name: 'Local ja' }
    const enUs = { lang: 'en-US', localService: true, name: 'EN' }

    expect(pickJapaneseVoice([enUs, remoteJaJp, localJaJp])).toBe(localJaJp)
    expect(pickJapaneseVoice([enUs, localJa, remoteJaJp])).toBe(remoteJaJp)
    expect(pickJapaneseVoice([enUs, localJa])).toBe(localJa)
    expect(pickJapaneseVoice([enUs])).toBeNull()
    expect(pickJapaneseVoice([])).toBeNull()
    expect(pickJapaneseVoice(null)).toBeNull()
  })
})

describe('createTtsPlayer', () => {
  function setupSynth(voices = []) {
    const utterances = []
    const synth = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: vi.fn(() => voices),
      speak: vi.fn((u) => {
        synth.speaking = true
        utterances.push(u)
      }),
      cancel: vi.fn(() => {
        synth.speaking = false
        synth.pending = false
      }),
      resume: vi.fn(),
    }
    const player = createTtsPlayer({
      getSynth: () => synth,
      createUtterance: (text) => ({ text, lang: '', rate: 1, pitch: 1, voice: null }),
    })
    return { synth, utterances, player }
  }

  it('calls synth.speak synchronously with ja-JP and selected Japanese voice', () => {
    const jaVoice = { lang: 'ja-JP', localService: true, name: 'Kyoko' }
    const { synth, utterances, player } = setupSynth([jaVoice])

    const result = player.play({
      target: 'word:0',
      lesson: 1,
      text: '私',
      reading: 'わたし',
    })

    expect(result).toEqual({ target: 'word:0', source: 'tts', text: 'わたし' })
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(utterances[0].text).toBe('わたし')
    expect(utterances[0].lang).toBe('ja-JP')
    expect(utterances[0].voice).toBe(jaVoice)
  })

  it('triggers onEnded on normal completion and onError on synthesis error', () => {
    const { utterances, player } = setupSynth()
    const onEnded = vi.fn()
    const onError = vi.fn()

    player.play({ target: 'word:0', lesson: 1, text: '私', reading: 'わたし', onEnded, onError })
    utterances[0].onend()
    expect(onEnded).toHaveBeenCalledWith('word:0')
    expect(onError).not.toHaveBeenCalled()

    player.play({ target: 'word:1', lesson: 1, text: '学生', reading: 'がくせい', onEnded, onError })
    utterances[1].onerror({ error: 'synthesis-failed' })
    expect(onError).toHaveBeenCalledWith('word:1')
  })

  it('cancels previous utterance via onStopped and ignores stale canceled errors', () => {
    const { synth, utterances, player } = setupSynth()
    const onStopped = vi.fn()
    const onError = vi.fn()

    player.play({ target: 'word:0', lesson: 1, text: '私', reading: 'わたし', onStopped, onError })
    player.play({ target: 'sentence:0:0', lesson: 1, text: '私は学生です。', onStopped, onError })

    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(onStopped).toHaveBeenCalledWith('word:0')

    // Stale error fired asynchronously after the first utterance was replaced
    utterances[0].onerror({ error: 'canceled' })
    utterances[0].onerror({ error: 'synthesis-failed' })
    expect(onError).not.toHaveBeenCalled()
  })

  it('treats canceled/interrupted on active utterance as stop rather than error', () => {
    const { utterances, player } = setupSynth()
    const onStopped = vi.fn()
    const onError = vi.fn()

    player.play({ target: 'word:0', lesson: 1, text: '私', onStopped, onError })
    utterances[0].onerror({ error: 'interrupted' })

    expect(onStopped).toHaveBeenCalledWith('word:0')
    expect(onError).not.toHaveBeenCalled()
  })

  it('stop() cancels active speech and invokes onStopped', () => {
    const { synth, player } = setupSynth()
    const onStopped = vi.fn()

    player.play({ target: 'word:0', lesson: 1, text: '私', onStopped })
    player.stop()

    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(onStopped).toHaveBeenCalledWith('word:0')
  })

  it('throws audio-unavailable when speechSynthesis is missing', () => {
    const player = createTtsPlayer({
      getSynth: () => null,
      createUtterance: (text) => ({ text }),
    })

    expect(() => player.play({ target: 'word:0', lesson: 1, text: '私' })).toThrowError(/unavailable/)
    try {
      player.play({ target: 'word:0', lesson: 1, text: '私' })
    } catch (error) {
      expect(error.code).toBe('audio-unavailable')
    }
  })
})
