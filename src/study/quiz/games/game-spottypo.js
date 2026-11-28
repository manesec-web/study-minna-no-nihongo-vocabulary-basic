// 平假名大家來找碴 (spottypo): six 漢字＋假名＋中文 cards, exactly five correct
// and one whose reading had a single kana changed. Tap the changed card before
// the timer runs out.
import { fillQueue, rng01, shuffled } from './shared.js'

export const usesPool = false
export const usesRng = true

const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'

function eligibleWords(faces) {
  return faces.filter((f) => f.hasKanji && f.kana && f.zh && Array.from(f.kana).length >= 2)
}

export function eligible(faces) {
  const words = eligibleWords(faces)
  if (words.length < 6) {
    return { ok: false, reason: '需要至少 6 個「有漢字、讀音與中文」且讀音 ≥2 假名的單詞' }
  }
  return { ok: true, reason: null }
}

function changeOne(kana, rng) {
  const chars = Array.from(kana)
  const at = Math.floor(rng01(rng) * chars.length)
  const pool = KANA.replace(chars[at], '')
  chars[at] = pool[Math.floor(rng01(rng) * pool.length)]
  return chars.join('')
}

function buildQuestion(round, rng) {
  const state = round.state
  const pool = eligibleWords(round.faces)
  const target = state.order[state.index]
  const others = shuffled(
    pool.filter((w) => w.ref !== target.ref),
    rng,
  ).slice(0, 5)
  const picked = [target, ...others]
  const ordered = shuffled(picked, rng)
  const oddAt = ordered.indexOf(target)
  state.cards = ordered.map((word, at) => {
    const kana = at === oddAt ? changeOne(word.kana, rng) : word.kana
    return { word: word.ref, kanji: word.kanji, kana, zh: word.zh }
  })
  state.oddIndex = oddAt
  state.wrongIndices = []
  state.phase = 'ask'
  round.reveal = null
  round.flash = null
}

function advance(round) {
  const state = round.state
  state.index += 1
  if (state.index >= state.total) {
    round.done = true
    round.cleared = true
    state.phase = 'done'
    return true
  }
  buildQuestion(round, round.rng)
  return false
}

export function create(round, faces, _poolFaces, rng) {
  const order = fillQueue(eligibleWords(faces), faces.length, rng)
  round.state = {
    order,
    index: 0,
    total: order.length,
    cards: [],
    oddIndex: -1,
    wrongIndices: [],
    phase: 'ask',
  }
  buildQuestion(round, rng)
}

export function act(round, action) {
  const state = round.state
  if (action.type === 'tap' && state.phase === 'ask') {
    if (action.index < 0 || action.index >= state.cards.length || (state.wrongIndices ?? []).includes(action.index)) {
      return { life: 0, score: 0, clock: null, message: null }
    }
    if (action.index === state.oddIndex) {
      round.streak += 1
      round.flash = null
      const done = advance(round)
      return {
        life: 0,
        score: 20 + round.streak * 5,
        clock: done ? 'stop' : 'reset',
        message: '找到了',
      }
    }
    state.wrongIndices = [...(state.wrongIndices ?? []), action.index]
    round.streak = 0
    round.flash = 'wrong'
    return { life: -1, score: 0, clock: null, message: '找錯', mistakes: [state.order[state.index]] }
  }
  if (action.type === 'confirm' && state.phase === 'reveal') {
    round.reveal = null
    round.flash = null
    const done = advance(round)
    return { life: 0, score: 0, clock: done ? 'stop' : 'start', message: null }
  }
  if (action.type === 'timeout' && state.phase === 'ask') {
    round.streak = 0
    round.flash = 'wrong'
    round.reveal = { text: state.cards[state.oddIndex].kana }
    state.phase = 'reveal'
    return { life: -1, score: 0, clock: 'stop', message: '時間到', mistakes: [state.order[state.index]] }
  }
  return { life: 0, score: 0, clock: null, message: null }
}
