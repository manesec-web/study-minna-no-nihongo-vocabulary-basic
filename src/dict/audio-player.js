// Browser Web Speech API (TTS) player implementing the swappable
// `{ play, stop }` interface so recorded audio archives can replace it later
// without changing the reader view, session state, or command contract.

export class AudioError extends Error {
  constructor(detail) {
    super(detail?.message ?? 'audio unavailable')
    this.name = 'AudioError'
    this.code = 'audio-unavailable'
    if (detail !== undefined) this.details = detail
  }
}

export function ttsSpeechText(text, reading = '') {
  const rawReading = typeof reading === 'string' ? reading.trim() : ''
  const rawText = typeof text === 'string' ? text.trim() : ''
  const base = rawReading || rawText
  if (!base) return ''

  const cleaned = base
    .replace(/（[^）]*）|\([^)]*\)/g, '')
    .replace(/\//g, '、')
    .replace(/^[～〜…\s、]+|[～〜…\s、]+$/g, '')
    .replace(/[～〜…]+/g, '、')
    .replace(/、+/g, '、')
    .trim()

  return cleaned || base
}

export function pickJapaneseVoice(voices) {
  if (!Array.isArray(voices) || voices.length === 0) return null
  const normalized = voices.map((voice) => ({
    voice,
    lang: String(voice?.lang ?? '').toLowerCase().replace('_', '-'),
    local: voice?.localService === true,
  }))

  const exactLocal = normalized.find((item) => item.lang === 'ja-jp' && item.local)
  if (exactLocal) return exactLocal.voice
  const exactAny = normalized.find((item) => item.lang === 'ja-jp')
  if (exactAny) return exactAny.voice

  const prefixLocal = normalized.find((item) => item.lang.startsWith('ja') && item.local)
  if (prefixLocal) return prefixLocal.voice
  const prefixAny = normalized.find((item) => item.lang.startsWith('ja'))
  if (prefixAny) return prefixAny.voice

  return null
}

function defaultGetSynth() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    return window.speechSynthesis
  }
  return globalThis.speechSynthesis ?? null
}

function defaultCreateUtterance(spoken) {
  return typeof SpeechSynthesisUtterance === 'function' ? new SpeechSynthesisUtterance(spoken) : null
}

export function createTtsPlayer(deps = {}) {
  const getSynth = deps.getSynth ?? defaultGetSynth
  const createUtterance = deps.createUtterance ?? defaultCreateUtterance

  let current = null
  let tokenSeq = 0

  function stop({ notify = true } = {}) {
    const prev = current
    current = null
    tokenSeq += 1

    const synth = getSynth()
    if (synth && (prev || synth.speaking || synth.pending) && typeof synth.cancel === 'function') {
      try {
        synth.cancel()
      } catch {
        /* ignore speechSynthesis cancel errors */
      }
    }

    if (notify && prev && typeof prev.onStopped === 'function') {
      prev.onStopped(prev.target)
    }
  }

  function play({ target, lesson, text, reading = '', onEnded, onError, onStopped }) {
    const synth = getSynth()
    if (!synth || typeof synth.speak !== 'function') {
      throw new AudioError({ target, lesson, message: 'speech synthesis unavailable' })
    }

    const spoken = ttsSpeechText(text, reading)
    if (!spoken) {
      throw new AudioError({ target, lesson, message: 'empty speech text' })
    }

    const utterance = createUtterance(spoken)
    if (!utterance) {
      throw new AudioError({ target, lesson, message: 'SpeechSynthesisUtterance unavailable' })
    }

    // Cancel any active utterance first so the previous element loses its
    // playing tint immediately before speaking the new one.
    stop({ notify: true })

    utterance.lang = 'ja-JP'
    utterance.rate = 1
    utterance.pitch = 1

    try {
      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : []
      const voice = pickJapaneseVoice(voices)
      if (voice) utterance.voice = voice
    } catch {
      /* ignore getVoices failures and rely on utterance.lang */
    }

    const token = ++tokenSeq
    // Hold a strong reference to `utterance` in `current` to guard against
    // mid-speech garbage collection in Safari/Chrome.
    current = { token, target, utterance, onStopped }

    utterance.onend = () => {
      if (!current || current.token !== token) return
      current = null
      if (typeof onEnded === 'function') onEnded(target)
    }

    utterance.onerror = (event) => {
      if (!current || current.token !== token) return
      current = null
      if (event?.error === 'canceled' || event?.error === 'interrupted') {
        if (typeof onStopped === 'function') onStopped(target)
        return
      }
      if (typeof onError === 'function') onError(target)
    }

    try {
      // Must be invoked synchronously in the user gesture stack (no await before speak).
      synth.speak(utterance)
      if (synth.paused && typeof synth.resume === 'function') {
        synth.resume()
      }
    } catch (error) {
      if (current?.token === token) current = null
      if (typeof onError === 'function') onError(target)
      throw new AudioError({
        target,
        lesson,
        message: `speech synthesis failed: ${error instanceof Error ? error.message : String(error)}`,
      })
    }

    return { target, source: 'tts', text: spoken }
  }

  return { play, stop }
}

export const ttsPlayer = createTtsPlayer()
export const playEntry = (options) => ttsPlayer.play(options)
export const stopAudio = (options) => ttsPlayer.stop(options)
