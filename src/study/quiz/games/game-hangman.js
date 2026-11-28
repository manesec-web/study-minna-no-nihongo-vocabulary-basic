// 五十音劊子手 (hangman): Chinese clue + one underline per kana; guess from a
// full gojuon keyboard (dakuten, handakuten, small kana, ー included). Guessing
// an existing kana reveals every occurrence; a wrong guess costs a life and a
// repeated guess is free. The answer is normalised hiragana.
import { toHiragana } from '../../../dict/ruby.js'
import { buildKanaPad, fillQueue } from './shared.js'

export const usesPool = false
export const usesRng = true

function eligibleWords(faces) {
  return faces.filter((f) => f.zh && f.kana && Array.from(f.kana).length >= 1)
}

export function eligible(faces) {
  if (eligibleWords(faces).length < 1) {
    return { ok: false, reason: '需要至少 1 個有讀音與中文的單詞' }
  }
  return { ok: true, reason: null }
}

function loadWord(round, index) {
  const state = round.state
  const word = state.queue[index]
  state.index = index
  state.target = Array.from(word.kana)
  state.clue = word.zh
  state.guessed = []
  state.wrong = 0
  state.wrongAt = null
  state.maxWrong = 6
  state.phase = 'play'
  // 36-key (6×6) pad that always carries every kana of the answer.
  state.pad = buildKanaPad(word.kana)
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
  loadWord(round, next)
  return false
}

export function create(round, faces, _poolFaces, rng) {
  const queue = fillQueue(eligibleWords(faces), faces.length, rng)
  round.state = {
    queue,
    index: 0,
    total: queue.length,
    target: [],
    clue: '',
    guessed: [],
    wrong: 0,
    wrongAt: null,
    maxWrong: 6,
    phase: 'play',
    pad: [],
  }
  loadWord(round, 0)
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
    if (!ch || state.guessed.includes(ch)) {
      return { life: 0, score: 0, clock: null, message: null }
    }
    state.guessed.push(ch)
    if (state.target.includes(ch)) {
      state.wrongAt = null
      round.streak += 1
      const won = state.target.every((c) => state.guessed.includes(c))
      if (won) {
        const done = advance(round)
        return {
          life: 0,
          score: 20 + round.streak * 5,
          clock: done ? 'stop' : 'reset',
          message: '猜中',
        }
      }
      return { life: 0, score: 5, clock: null, message: '命中' }
    }
    state.wrong += 1
    state.wrongAt = ch
    round.streak = 0
    if (state.wrong >= state.maxWrong) {
      round.flash = 'wrong'
      round.reveal = { text: state.target.join('') }
      state.phase = 'reveal'
      return { life: -1, score: 0, clock: 'stop', message: '用盡次數', mistakes: [state.queue[state.index]] }
    }
    return { life: -1, score: 0, clock: null, message: '猜錯' }
  }
  if (action.type === 'timeout') {
    round.streak = 0
    round.flash = 'wrong'
    round.reveal = { text: state.target.join('') }
    state.phase = 'reveal'
    return { life: -1, score: 0, clock: 'stop', message: '時間到', mistakes: [state.queue[state.index]] }
  }
  return { life: 0, score: 0, clock: null, message: null }
}
