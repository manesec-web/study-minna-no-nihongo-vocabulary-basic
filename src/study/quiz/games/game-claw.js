// 夾娃娃機 (claw): Japanese UFO Catcher arcade game. A claw glides across
// up to 5 prize capsules (1 correct + distractors); player nudges or times
// the grab button to hook the matching capsule.
import { mcQuestion, noop, pick, wrongEvent } from './shared.js'

export const usesPool = true
export const usesRng = true

export function eligible(faces) {
  const distinctZh = new Set(faces.map((f) => f.zh).filter(Boolean)).size
  if (faces.length < 2 || distinctZh < 2) {
    return { ok: false, reason: '需要至少 2 個不同中文意思的單詞才能擺放景品' }
  }
  return { ok: true, reason: null }
}

function buildCabinet(round, index) {
  const word = round.faces[index]
  const zhToJp = index % 2 === 0
  const promptFace = zhToJp ? 'zh' : pick(['jp', 'kana'], round.rng)
  const answerFace = zhToJp ? pick(['jp', 'kana'], round.rng) : 'zh'
  return mcQuestion(word, round.poolFaces ?? round.faces, round.rng, promptFace, answerFace, 5)
}

export function create(round, faces, _poolFaces, _rng) {
  round.state = {
    index: 0,
    total: faces.length,
    phase: 'play',
    question: null,
    clawSlot: 0,
    clawDir: 1,
    grabbedIndex: null,
    wrongIndices: [],
    lastGrab: null,
    eventSeq: 0,
  }
  round.state.question = buildCabinet(round, 0)
}

export function act(round, action) {
  const state = round.state
  const slots = state.question?.choices ?? []
  const maxSlot = Math.max(0, slots.length - 1)

  if (action.type === 'tick') {
    if (state.phase !== 'play' || slots.length <= 1) return noop()
    let next = state.clawSlot + state.clawDir
    if (next >= maxSlot) {
      next = maxSlot
      state.clawDir = -1
    } else if (next <= 0) {
      next = 0
      state.clawDir = 1
    }
    state.clawSlot = next
    return noop()
  }

  if (action.type === 'move') {
    if (state.phase !== 'play' || slots.length <= 1) return noop()
    let next = state.clawSlot
    if (action.value === 'left') next = Math.max(0, state.clawSlot - 1)
    else if (action.value === 'right') next = Math.min(maxSlot, state.clawSlot + 1)
    else if (Number.isInteger(action.value)) next = Math.max(0, Math.min(maxSlot, action.value))
    else return noop()
    state.clawSlot = next
    return noop()
  }

  if (action.type === 'grab') {
    if (state.phase !== 'play') return noop()
    const slot = Number.isInteger(action.index)
      ? Math.max(0, Math.min(maxSlot, action.index))
      : state.clawSlot
    state.clawSlot = slot
    if (state.wrongIndices.includes(slot)) return noop()

    state.eventSeq += 1
    if (slot === state.question.correctIndex) {
      state.grabbedIndex = slot
      state.phase = 'correct'
      round.streak += 1
      round.flash = 'correct'
      state.lastGrab = { seq: state.eventSeq, index: slot, kind: 'hit' }
      return { life: 0, score: 10 + round.streak, clock: 'stop', message: '夾中景品' }
    }

    state.wrongIndices = [...state.wrongIndices, slot]
    round.streak = 0
    round.flash = 'wrong'
    state.lastGrab = { seq: state.eventSeq, index: slot, kind: 'miss' }
    const word = round.faces[state.index]
    return { life: -1, score: 0, clock: null, message: '爪子滑落', mistakes: word ? [word] : [] }
  }

  if (action.type === 'next' || action.type === 'confirm') {
    if (state.phase !== 'correct' && state.phase !== 'reveal') return noop()
    state.index += 1
    round.flash = null
    round.reveal = null
    state.grabbedIndex = null
    state.wrongIndices = []
    if (state.index >= round.faces.length) {
      round.done = true
      round.cleared = true
      state.phase = 'done'
      return { life: 0, score: 0, clock: 'stop', message: null }
    }
    state.question = buildCabinet(round, state.index)
    state.clawSlot = 0
    state.clawDir = 1
    state.phase = 'play'
    return { life: 0, score: 0, clock: 'start', message: null }
  }

  if (action.type === 'timeout') {
    if (state.phase !== 'play') return noop()
    round.streak = 0
    const word = round.faces[state.index]
    const correctText = state.question.choices[state.question.correctIndex]?.text ?? ''
    const event = wrongEvent(round, correctText)
    return { ...event, message: '時間到', mistakes: word ? [word] : [] }
  }

  return noop()
}
