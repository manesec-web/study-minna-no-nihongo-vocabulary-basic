import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRegistry } from '../engine/registry.js'
import { createSession } from '../engine/session.js'
import { HINT_MS, UNAVAILABLE_HINT, specs as audioSpecs } from './audio.js'

function setup(playerOverrides = {}) {
  const audioPlayer = {
    play: vi.fn((opts) => ({ target: opts.target, source: 'tts' })),
    stop: vi.fn(),
    ...playerOverrides,
  }
  const registry = createRegistry()
  registry.registerAll(audioSpecs({ audioPlayer }))
  const session = createSession()
  session.screen = 'reader'
  session.items = [{ lesson: 1, index: 0 }]
  return { registry, session, audioPlayer }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('audio.play & audio.stop', () => {
  it('marks target playing and clears it when onEnded fires', async () => {
    let callbacks
    const { registry, session } = setup({
      play: vi.fn((opts) => {
        callbacks = opts
        return { target: opts.target, source: 'tts' }
      }),
    })

    const res = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
      reading: 'わたし',
    })

    expect(res.ok).toBe(true)
    expect(res.result).toEqual({ target: 'word:0', lesson: 1, source: 'tts' })
    expect(session.audio.states['word:0']).toBe('playing')

    callbacks.onEnded('word:0')
    expect(session.audio.states['word:0']).toBeUndefined()
  })

  it('clears previous target when onStopped fires for a new playback', async () => {
    const { registry, session } = setup({
      play: vi.fn((opts) => {
        opts.onStopped?.('prev')
        return { target: opts.target, source: 'tts' }
      }),
    })
    session.audio.states.prev = 'playing'

    const res = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
    })

    expect(res.ok).toBe(true)
    expect(session.audio.states.prev).toBeUndefined()
    expect(session.audio.states['word:0']).toBe('playing')
  })

  it('tracks downloading state for async audio providers before playing', async () => {
    let resolvePlay
    const { registry, session } = setup({
      play: vi.fn((opts) => {
        opts.onDownload?.()
        return new Promise((resolve) => {
          resolvePlay = () => resolve({ target: opts.target, source: 'archive' })
        })
      }),
    })

    const pending = registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
    })
    expect(session.audio.states['word:0']).toBe('downloading')

    resolvePlay()
    const res = await pending
    expect(res.ok).toBe(true)
    expect(session.audio.states['word:0']).toBe('playing')
  })

  it('sets unavailable hint toast on failure and clears it after HINT_MS', async () => {
    vi.useFakeTimers()
    const { registry, session } = setup({
      play: vi.fn(() => {
        throw Object.assign(new Error('no tts'), { code: 'audio-unavailable' })
      }),
    })

    const res = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
    })

    expect(res.ok).toBe(false)
    expect(res.error.code).toBe('audio-unavailable')
    expect(session.audio.states['word:0']).toBeUndefined()
    expect(session.audio.hint).toBe(UNAVAILABLE_HINT)

    vi.advanceTimersByTime(HINT_MS)
    expect(session.audio.hint).toBeNull()
  })

  it('rejects bad params with invalid-params', async () => {
    const { registry, session } = setup()
    const badTarget = await registry.dispatch(session, 'audio.play', {
      target: '',
      lesson: 1,
      text: '私',
    })
    const badLesson = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 0,
      text: '私',
    })
    const badText = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '',
    })

    expect(badTarget.error.code).toBe('invalid-params')
    expect(badLesson.error.code).toBe('invalid-params')
    expect(badText.error.code).toBe('invalid-params')
  })

  it('is disabled outside reader or when items is empty', async () => {
    const { registry, session } = setup()
    session.screen = 'home'
    const homeRes = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
    })
    expect(homeRes.ok).toBe(false)
    expect(homeRes.error.code).toBe('command-disabled')

    session.screen = 'reader'
    session.items = []
    const emptyRes = await registry.dispatch(session, 'audio.play', {
      target: 'word:0',
      lesson: 1,
      text: '私',
    })
    expect(emptyRes.ok).toBe(false)
    expect(emptyRes.error.code).toBe('command-disabled')
  })

  it('audio.stop stops the player and clears all active states', () => {
    const { registry, session, audioPlayer } = setup()
    session.audio.states['word:0'] = 'playing'
    session.audio.states['sentence:0:1'] = 'downloading'

    const res = registry.dispatch(session, 'audio.stop')
    expect(res.ok).toBe(true)
    expect(audioPlayer.stop).toHaveBeenCalledWith({ notify: true })
    expect(session.audio.states).toEqual({})
  })
})
