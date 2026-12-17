// 黃金礦工 (miner): Gold Miner underground ore-grabbing quiz. A winch
// pendulum sweeps across up to 5 buried gold/gem nuggets; the player times the
// hook cast (or taps a nugget directly) to mine the matching word.
import { mcQuestion, noop, pick, wrongEvent } from './shared.js'

export const usesPool = true
export const usesRng = true

export const MINER_PIVOT = { x: 0.5, y: 0.19 }
export const MINER_ANGLE_MIN = -54
export const MINER_ANGLE_MAX = 54
export const MINER_ANGLE_STEP = 6
export const MINER_AIM_TOLERANCE = 10

export const MINER_SLOTS = [
  { x: 0.15, y: 0.54, angle: -50, ore: 'gold' },
  { x: 0.31, y: 0.80, angle: -24, ore: 'gem' },
  { x: 0.50, y: 0.62, angle: 0, ore: 'gold' },
  { x: 0.69, y: 0.80, angle: 24, ore: 'gem' },
  { x: 0.85, y: 0.54, angle: 50, ore: 'gold' },
]

const SLOT_LAYOUTS = {
  1: [2],
  2: [1, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
}

export function minerSlotAt(index, count = 5) {
  const safeCount = Math.max(1, Math.min(5, Number(count) || 5))
  const layout = SLOT_LAYOUTS[safeCount] ?? SLOT_LAYOUTS[5]
  const safeIndex = Math.max(0, Math.min(layout.length - 1, Number(index) || 0))
  return MINER_SLOTS[layout[safeIndex]]
}

export function aimedNuggetIndex(angle, choices, wrongIndices = []) {
  if (!Array.isArray(choices) || choices.length === 0) return null
  const blocked = new Set(wrongIndices)
  let bestIndex = null
  let bestDiff = Infinity
  for (let i = 0; i < choices.length; i += 1) {
    if (blocked.has(i)) continue
    const diff = Math.abs(angle - choices[i].angle)
    if (diff <= MINER_AIM_TOLERANCE && diff < bestDiff) {
      bestDiff = diff
      bestIndex = i
    }
  }
  return bestIndex
}

export function eligible(faces) {
  const distinctZh = new Set(faces.map((f) => f.zh).filter(Boolean)).size
  if (faces.length < 2 || distinctZh < 2) {
    return { ok: false, reason: '需要至少 2 個不同中文意思的單詞才能開採礦脈' }
  }
  return { ok: true, reason: null }
}

function buildMine(round, index) {
  const word = round.faces[index]
  const zhToJp = index % 2 === 0
  const promptFace = zhToJp ? 'zh' : pick(['jp', 'kana'], round.rng)
  const answerFace = zhToJp ? pick(['jp', 'kana'], round.rng) : 'zh'
  const question = mcQuestion(word, round.poolFaces ?? round.faces, round.rng, promptFace, answerFace, 5)
  const count = question.choices.length
  question.choices = question.choices.map((c, i) => {
    const slot = minerSlotAt(i, count)
    return {
      ...c,
      x: slot.x,
      y: slot.y,
      angle: slot.angle,
      ore: slot.ore,
    }
  })
  return question
}

export function create(round, faces, _poolFaces, _rng) {
  const question = buildMine(round, 0)
  const angle = MINER_ANGLE_MIN
  round.state = {
    index: 0,
    total: faces.length,
    gold: 0,
    phase: 'play',
    question,
    angle,
    angleDir: 1,
    aimedIndex: aimedNuggetIndex(angle, question.choices, []),
    minedIndex: null,
    wrongIndices: [],
    lastCast: null,
    eventSeq: 0,
  }
}

export function act(round, action) {
  const state = round.state
  const choices = state.question?.choices ?? []

  if (action.type === 'tick') {
    if (state.phase !== 'play') return noop()
    let next = state.angle + state.angleDir * MINER_ANGLE_STEP
    if (next >= MINER_ANGLE_MAX) {
      next = MINER_ANGLE_MAX
      state.angleDir = -1
    } else if (next <= MINER_ANGLE_MIN) {
      next = MINER_ANGLE_MIN
      state.angleDir = 1
    }
    state.angle = next
    state.aimedIndex = aimedNuggetIndex(next, choices, state.wrongIndices)
    return noop()
  }

  if (action.type === 'move') {
    if (state.phase !== 'play') return noop()
    let next = state.angle
    if (action.value === 'left') {
      next = Math.max(MINER_ANGLE_MIN, state.angle - MINER_ANGLE_STEP)
    } else if (action.value === 'right') {
      next = Math.min(MINER_ANGLE_MAX, state.angle + MINER_ANGLE_STEP)
    } else if (Number.isInteger(action.value)) {
      const idx = Math.max(0, Math.min(choices.length - 1, action.value))
      if (choices[idx]) next = choices[idx].angle
    } else {
      return noop()
    }
    state.angle = next
    state.aimedIndex = aimedNuggetIndex(next, choices, state.wrongIndices)
    return noop()
  }

  if (action.type === 'cast' || action.type === 'choose') {
    if (state.phase !== 'play') return noop()
    let targetIndex
    if (Number.isInteger(action.index)) {
      if (action.index < 0 || action.index >= choices.length) return noop()
      if (state.wrongIndices.includes(action.index)) return noop()
      targetIndex = action.index
      state.angle = choices[targetIndex].angle
    } else {
      targetIndex = aimedNuggetIndex(state.angle, choices, state.wrongIndices)
    }

    state.eventSeq += 1
    if (targetIndex === null) {
      state.lastCast = {
        seq: state.eventSeq,
        angle: state.angle,
        index: null,
        kind: 'empty',
        reward: 0,
      }
      return { life: 0, score: 0, clock: null, message: '空鉤' }
    }

    const picked = choices[targetIndex]
    if (targetIndex === state.question.correctIndex) {
      state.minedIndex = targetIndex
      state.aimedIndex = targetIndex
      state.phase = 'correct'
      round.streak += 1
      const reward = 100 + Math.max(0, round.streak - 1) * 20
      state.gold += reward
      round.flash = 'correct'
      state.lastCast = {
        seq: state.eventSeq,
        angle: picked.angle,
        index: targetIndex,
        x: picked.x,
        y: picked.y,
        kind: 'hit',
        reward,
      }
      return { life: 0, score: 10 + round.streak, clock: 'stop', message: '挖到黃金' }
    }

    state.wrongIndices = [...state.wrongIndices, targetIndex]
    state.aimedIndex = aimedNuggetIndex(state.angle, choices, state.wrongIndices)
    round.streak = 0
    round.flash = 'wrong'
    state.lastCast = {
      seq: state.eventSeq,
      angle: picked.angle,
      index: targetIndex,
      x: picked.x,
      y: picked.y,
      kind: 'miss',
      reward: 0,
    }
    const word = round.faces[state.index]
    return { life: -1, score: 0, clock: null, message: '挖到石頭', mistakes: word ? [word] : [] }
  }

  if (action.type === 'next' || action.type === 'confirm') {
    if (state.phase !== 'correct' && state.phase !== 'reveal') return noop()
    state.index += 1
    round.flash = null
    round.reveal = null
    state.minedIndex = null
    state.wrongIndices = []
    if (state.index >= round.faces.length) {
      round.done = true
      round.cleared = true
      state.phase = 'done'
      return { life: 0, score: 0, clock: 'stop', message: null }
    }
    state.question = buildMine(round, state.index)
    state.angle = MINER_ANGLE_MIN
    state.angleDir = 1
    state.aimedIndex = aimedNuggetIndex(state.angle, state.question.choices, [])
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
