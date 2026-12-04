// Audio playback commands (`audio.play`, `audio.stop`).
// Uses the swappable `{ play, stop }` player abstraction (defaulting to the
// browser TTS player in `src/dict/audio-player.js`), so recorded audio bins
// can replace TTS later without altering the command contract or reader view.
import { CommandError } from '../engine/errors.js'
import { AudioError, ttsPlayer } from '../dict/audio-player.js'

export const UNAVAILABLE_HINT = '該音頻暫時無法播放'
export const HINT_MS = 2200

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

export function specs(deps = {}) {
  const player =
    deps.audioPlayer ??
    (deps.playEntry ? { play: deps.playEntry, stop: deps.stopAudio ?? (() => {}) } : ttsPlayer)

  let hintTimer = null

  function markUnavailable(session) {
    session.audio.hint = UNAVAILABLE_HINT
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => {
      if (session.audio.hint === UNAVAILABLE_HINT) session.audio.hint = null
    }, HINT_MS)
  }

  return [
    {
      id: 'audio.play',
      params: ['target', 'lesson', 'text'],
      enabled: (session) => session.screen === 'reader' && session.items.length > 0,
      run: async (session, params) => {
        const { target, lesson, text, reading } = params
        if (typeof target !== 'string' || target === '') {
          throw new CommandError('invalid-params', 'audio.play needs a target id')
        }
        if (!Number.isInteger(lesson) || lesson <= 0) {
          throw new CommandError('invalid-params', 'audio.play needs a positive lesson number')
        }
        if (typeof text !== 'string' || text === '') {
          throw new CommandError('invalid-params', 'audio.play needs the Japanese text')
        }
        if (reading !== undefined && typeof reading !== 'string') {
          throw new CommandError('invalid-params', 'audio.play reading must be a string')
        }

        const states = session.audio.states
        let settled = false

        try {
          // Invoke player.play synchronously before `await` so Web Speech API
          // runs inside the user-gesture call stack on mobile browsers.
          const playback = player.play({
            target,
            lesson,
            text,
            reading: reading ?? '',
            onDownload: () => {
              states[target] = 'downloading'
            },
            onEnded: (finishedTarget) => {
              if (finishedTarget === target) settled = true
              if (states[finishedTarget] !== undefined) delete states[finishedTarget]
            },
            onError: (failedTarget) => {
              if (failedTarget === target) settled = true
              if (states[failedTarget] !== undefined) delete states[failedTarget]
              markUnavailable(session)
            },
            onStopped: (stoppedTarget) => {
              if (stoppedTarget === target) settled = true
              if (states[stoppedTarget] !== undefined) delete states[stoppedTarget]
            },
          })

          const result = await playback
          if (!settled) {
            states[target] = 'playing'
          }
          return { target, lesson, source: result?.source ?? 'tts' }
        } catch (error) {
          if (states[target] !== undefined) delete states[target]
          markUnavailable(session)
          if (error?.code === 'audio-unavailable' || error?.code === 'invalid-params') {
            throw error
          }
          throw new AudioError({ lesson, target, message: errorMessage(error) })
        }
      },
    },
    {
      id: 'audio.stop',
      params: [],
      enabled: () => true,
      run: (session) => {
        player.stop({ notify: true })
        for (const key of Object.keys(session.audio.states)) {
          delete session.audio.states[key]
        }
        return { stopped: true }
      },
    },
  ]
}
