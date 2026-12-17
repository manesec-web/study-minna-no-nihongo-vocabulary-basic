// 極速跑酷 (runner): 3-lane mobile-ad style gate runner. Runner sprints in
// lane 0, 1, or 2 toward an approaching 3-gate wall (1 correct + 2 distractors).
import { faceOf, noop, pick, sameRef, shuffled } from './shared.js'

export const usesPool = true
export const usesRng = true

export const LANE_COUNT = 3
export const GATE_STEP = 14

export function eligible(faces) {
  const distinctZh = new Set(faces.map((f) => f.zh).filter(Boolean)).size
  if (faces.length < 2 || distinctZh < 2) {
    return { ok: false, reason: '需要至少 2 個不同中文意思的單詞才能開始跑酷' }
  }
  return { ok: true, reason: null }
}

function clampLane(lane) {
  return Math.max(0, Math.min(LANE_COUNT - 1, lane))
}

function buildGate(round) {
  const state = round.state
  const wordIndex = state.words[state.position]
  const targetWord = round.faces[wordIndex]
  const zhToJp = state.position % 2 === 0
  const promptFace = zhToJp ? 'zh' : 'jp'
  const answerFace = zhToJp ? pick(['jp', 'kana'], round.rng) : 'zh'
  const correctText = faceOf(targetWord, answerFace)
  const seen = new Set([correctText])
  const distractors = []

  const candidates = shuffled([...(round.poolFaces ?? []), ...round.faces], round.rng)
  for (const other of candidates) {
    if (sameRef(other.ref, targetWord.ref)) continue
    const text = faceOf(other, answerFace)
    if (!text || seen.has(text)) continue
    seen.add(text)
    distractors.push({ text, correct: false, obstacle: false })
    if (distractors.length >= 2) break
  }
  while (distractors.length < 2) {
    distractors.push({ text: '🚧', correct: false, obstacle: true })
  }

  const lanes = shuffled([{ text: correctText, correct: true, obstacle: false }, ...distractors], round.rng)
  state.lanes = lanes
  state.correctLane = lanes.findIndex((l) => l.correct)
  state.gateY = 0
  state.targetWord = wordIndex
  state.promptFace = promptFace
  state.promptText = faceOf(targetWord, promptFace)
}

function finishRound(round) {
  const state = round.state
  round.done = true
  round.cleared = state.hit >= state.total
  state.phase = 'done'
}

function resolveGate(round) {
  const state = round.state
  const lane = state.playerLane
  const chosen = state.lanes[lane]
  state.eventSeq += 1
  state.resolved += 1
  state.position += 1

  if (chosen?.correct) {
    state.hit += 1
    round.streak += 1
    round.flash = null
    state.lastGate = { seq: state.eventSeq, lane, kind: 'hit' }
    if (state.resolved >= state.total) {
      finishRound(round)
      return {
        life: 0,
        score: 15 + round.streak,
        clock: 'stop',
        message: round.cleared ? '衝刺通關' : '跑酷結束',
      }
    }
    buildGate(round)
    return { life: 0, score: 10 + round.streak, clock: 'reset', message: '衝破閘門' }
  }

  const target = round.faces[state.targetWord]
  const mistakes = target ? [target] : []
  state.miss += 1
  round.streak = 0
  round.flash = 'wrong'
  state.lastGate = { seq: state.eventSeq, lane, kind: 'miss' }
  if (state.resolved >= state.total) {
    finishRound(round)
    return { life: -1, score: 0, clock: 'stop', message: '撞上障礙', mistakes }
  }
  buildGate(round)
  return { life: -1, score: 0, clock: null, message: '撞上障礙', mistakes }
}

export function create(round, faces, _poolFaces, rng) {
  const words = shuffled(faces.map((_f, at) => at), rng)
  round.state = {
    words,
    position: 0,
    resolved: 0,
    total: faces.length,
    hit: 0,
    miss: 0,
    playerLane: 1,
    gateY: 0,
    lanes: [],
    correctLane: 0,
    targetWord: 0,
    promptFace: 'zh',
    promptText: '',
    lastGate: null,
    eventSeq: 0,
    phase: 'play',
  }
  buildGate(round)
}

export function act(round, action) {
  const state = round.state
  if (state.phase !== 'play') return noop()

  if (action.type === 'move') {
    let next = state.playerLane
    if (action.value === 'left') next = clampLane(state.playerLane - 1)
    else if (action.value === 'right') next = clampLane(state.playerLane + 1)
    else if (Number.isInteger(action.value)) next = clampLane(action.value)
    else return noop()
    if (next === state.playerLane) return noop()
    state.playerLane = next
    return noop()
  }

  if (action.type === 'dash') {
    return resolveGate(round)
  }

  if (action.type === 'tick') {
    state.gateY += GATE_STEP
    if (state.gateY < 100) return noop()
    return resolveGate(round)
  }

  if (action.type === 'timeout') {
    const target = round.faces[state.targetWord]
    round.done = true
    round.cleared = false
    state.phase = 'done'
    return {
      life: -1,
      score: 0,
      clock: 'stop',
      message: '時間到',
      mistakes: target ? [target] : [],
    }
  }

  return noop()
}
