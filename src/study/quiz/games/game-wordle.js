// 日語版 Wordle (wordle): guess a 4–5 kana reading. Colours follow the standard
// two-pass rule so repeated kana are counted correctly. Non-dictionary guesses
// are allowed; only the length gate consumes nothing on invalid input.
import { toHiragana } from '../../../dict/ruby.js'
import { buildKanaPad, fillQueue } from './shared.js'

export const usesPool = false
export const usesRng = true

export { buildKanaPad }

export function eligible(faces) {
  const usable = faces.filter((f) => {
    const len = Array.from(f.inputKana ?? f.kana).length
    return len === 4 || len === 5
  })
  if (usable.length === 0) return { ok: false, reason: '需要至少 1 個正規化後為 4 或 5 假名的單詞' }
  return { ok: true, reason: null }
}

export function colorGuess(target, guess) {
  const targetChars = Array.from(target)
  const guessChars = Array.from(guess)
  const result = new Array(guessChars.length).fill('muted')
  const remaining = {}
  for (const ch of targetChars) remaining[ch] = (remaining[ch] ?? 0) + 1
  // First pass: exact position.
  for (let i = 0; i < guessChars.length; i += 1) {
    if (guessChars[i] === targetChars[i]) {
      result[i] = 'green'
      remaining[guessChars[i]] -= 1
    }
  }
  // Second pass: present but wrong position.
  for (let i = 0; i < guessChars.length; i += 1) {
    if (result[i] !== 'green' && (remaining[guessChars[i]] ?? 0) > 0) {
      result[i] = 'yellow'
      remaining[guessChars[i]] -= 1
    }
  }
  return result
}

function loadTarget(round, index) {
  const state = round.state
  const target = state.queue[index]
  const chars = Array.from(target.inputKana ?? target.kana)
  state.index = index
  state.target = chars.join('')
  state.length = chars.length
  state.input = ''
  state.guesses = []
  // The hint stays closed: the mode never shows the Chinese meaning. The guess
  // budget scales with the reading so 4-kana words keep 6 tries and 5-kana
  // words get 7.
  state.maxGuesses = chars.length + 2
  // 36-key (6×6) pad that always carries every kana of the answer.
  state.pad = buildKanaPad(state.target)
  state.phase = 'play'
  round.reveal = null
  round.flash = null
}

function advance(round) {
  const state = round.state
  const next = state.index + 1
  if (next >= state.total) {
    round.done = true
    round.cleared = true
    state.phase = 'done'
    return true
  }
  loadTarget(round, next)
  return false
}

export function create(round, faces, _poolFaces, rng) {
  const usable = faces.filter((f) => {
    const len = Array.from(f.inputKana ?? f.kana).length
    return len === 4 || len === 5
  })
  const source = usable.length ? usable : faces
  const queue = fillQueue(source, faces.length, rng)
  round.state = {
    queue,
    index: 0,
    total: queue.length,
    target: '',
    length: 0,
    input: '',
    guesses: [],
    maxGuesses: 0,
    pad: [],
    phase: 'play',
  }
  loadTarget(round, 0)
}

export function act(round, action) {
  const state = round.state
  if (action.type === 'confirm' && state.phase === 'reveal') {
    const done = advance(round)
    return { life: 0, score: 0, clock: done ? 'stop' : 'start', message: null }
  }
  if (state.phase !== 'play') return { life: 0, score: 0, clock: null, message: null }
  if (action.type === 'input' && typeof action.value === 'string') {
    const ch = toHiragana(action.value)
    if (ch && state.input.length < state.length) state.input += ch
    return { life: 0, score: 0, clock: null, message: null }
  }
  if (action.type === 'backspace') {
    state.input = state.input.slice(0, -1)
    return { life: 0, score: 0, clock: null, message: null }
  }
  if (action.type === 'submit') {
    if (state.input.length !== state.length) {
      return { life: 0, score: 0, clock: null, message: '長度不符' }
    }
    const colors = colorGuess(state.target, state.input)
    state.guesses.push({ text: state.input, colors })
    const win = state.input === state.target
    state.input = ''
    if (win) {
      round.streak += 1
      round.flash = null
      const done = advance(round)
      return {
        life: 0,
        score: (done ? 30 : 20) + round.streak * 5,
        clock: done ? 'stop' : 'reset',
        message: '猜中',
      }
    }
    if (state.guesses.length >= state.maxGuesses) {
      round.streak = 0
      round.flash = 'wrong'
      round.reveal = { text: state.target }
      state.phase = 'reveal'
      return { life: -1, score: 0, clock: 'stop', message: '次數用盡', mistakes: [state.queue[state.index]] }
    }
    round.streak = 0
    return { life: 0, score: 0, clock: null, message: null }
  }
  if (action.type === 'timeout') {
    round.streak = 0
    round.flash = 'wrong'
    round.reveal = { text: state.target }
    state.phase = 'reveal'
    return { life: -1, score: 0, clock: 'stop', message: '時間到', mistakes: [state.queue[state.index]] }
  }
  return { life: 0, score: 0, clock: null, message: null }
}
