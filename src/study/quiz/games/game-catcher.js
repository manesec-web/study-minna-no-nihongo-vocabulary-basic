// 接蘋果 (catcher): 5-lane orchard hiragana apple-catching game. The prompt
// shows the Chinese meaning and caught kana progress; falling apples carry
// hiragana across 5 lanes and the player moves left/right to catch the next
// kana in order.
import { fillQueue, noop, shuffled } from './shared.js'

export const usesPool = false
export const usesRng = true

export const LANE_COUNT = 5
export const MAX_APPLES = 4
export const FALL_STEP = 14
export const SPAWN_EVERY_TICKS = 2
export const CATCH_Y = 88

const KANA_POOL = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんー'

function wordKana(word) {
  return word?.inputKana ?? word?.kana ?? ''
}

function eligibleWords(faces) {
  return faces.filter((f) => {
    const len = Array.from(wordKana(f)).length
    return f.zh && len >= 2 && len <= 6
  })
}

export function eligible(faces) {
  if (eligibleWords(faces).length < 1) {
    return { ok: false, reason: '需要至少 1 個讀音 2–6 假名且有中文的單詞' }
  }
  return { ok: true, reason: null }
}

function clampLane(lane) {
  return Math.max(0, Math.min(LANE_COUNT - 1, lane))
}

function currentWord(state) {
  return state.queue[state.position]
}

function targetChars(state) {
  return Array.from(wordKana(currentWord(state)))
}

function spawnApple(round) {
  const state = round.state
  if (state.apples.length >= MAX_APPLES) return false
  const chars = targetChars(state)
  const needed = chars[state.charIndex]
  if (!needed) return false

  const usedLanes = new Set(state.apples.filter((a) => a.y < 30).map((a) => a.lane))
  const freeLanes = [0, 1, 2, 3, 4].filter((l) => !usedLanes.has(l))
  const lanePool = freeLanes.length ? freeLanes : [0, 1, 2, 3, 4]
  const lane = shuffled(lanePool, round.rng)[0]

  const hasNeeded = state.apples.some((a) => a.char === needed)
  let char = needed
  if (hasNeeded) {
    const distractors = Array.from(KANA_POOL).filter((c) => c !== needed)
    char = shuffled(distractors, round.rng)[0]
  }

  state.apples.push({
    id: state.nextId++,
    lane,
    y: 0,
    char,
    isTarget: char === needed,
  })
  state.ticksSinceSpawn = 0
  return true
}

export function create(round, faces, _poolFaces, rng) {
  const pool = eligibleWords(faces)
  const queue = fillQueue(pool, faces.length, rng)
  round.state = {
    queue,
    position: 0,
    charIndex: 0,
    playerLane: 2,
    apples: [],
    nextId: 1,
    ticksSinceSpawn: 0,
    lastCatch: null,
    eventSeq: 0,
    phase: 'play',
  }
  spawnApple(round)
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

  if (action.type === 'tick') {
    for (const apple of state.apples) apple.y += FALL_STEP
    state.ticksSinceSpawn += 1

    const word = currentWord(state)
    const chars = targetChars(state)
    let needed = chars[state.charIndex]
    let lifeDelta = 0
    let scoreDelta = 0
    let clock = null
    let message = null
    const mistakes = []
    const kept = []
    let wordCleared = false

    for (const apple of state.apples) {
      if (apple.y >= CATCH_Y && apple.lane === state.playerLane) {
        state.eventSeq += 1
        if (apple.char === needed) {
          state.charIndex += 1
          round.streak += 1
          round.flash = null
          clock = 'reset'
          scoreDelta += 5
          message = '接到了'
          if (state.charIndex >= chars.length) {
            scoreDelta += 10 + round.streak
            state.position += 1
            state.charIndex = 0
            wordCleared = true
            state.lastCatch = {
              seq: state.eventSeq,
              id: apple.id,
              lane: apple.lane,
              char: apple.char,
              kind: 'good',
              wordClear: true,
            }
            break
          }
          needed = chars[state.charIndex]
          state.lastCatch = {
            seq: state.eventSeq,
            id: apple.id,
            lane: apple.lane,
            char: apple.char,
            kind: 'good',
            wordClear: false,
          }
        } else {
          lifeDelta -= 1
          round.streak = 0
          round.flash = 'wrong'
          message = '接錯假名'
          if (word && mistakes.length === 0) mistakes.push(word)
          state.lastCatch = {
            seq: state.eventSeq,
            id: apple.id,
            lane: apple.lane,
            char: apple.char,
            kind: 'bad',
            wordClear: false,
          }
        }
        continue
      }
      if (apple.y < 100) kept.push(apple)
    }

    if (wordCleared) {
      state.apples = []
      if (state.position >= state.queue.length) {
        round.done = true
        round.cleared = true
        state.phase = 'done'
        return { life: lifeDelta, score: scoreDelta, clock: 'stop', message: '收穫完成', mistakes }
      }
      spawnApple(round)
      return { life: lifeDelta, score: scoreDelta, clock: 'reset', message: '完成單詞', mistakes }
    }

    state.apples = kept
    // Refresh isTarget flags against current needed char
    const nowNeeded = targetChars(state)[state.charIndex]
    for (const apple of state.apples) apple.isTarget = apple.char === nowNeeded

    if (
      state.apples.length === 0 ||
      !state.apples.some((a) => a.char === nowNeeded) ||
      (state.apples.length < MAX_APPLES && state.ticksSinceSpawn >= SPAWN_EVERY_TICKS)
    ) {
      spawnApple(round)
    }

    return { life: lifeDelta, score: scoreDelta, clock, message, mistakes }
  }

  if (action.type === 'timeout') {
    const word = currentWord(state)
    round.done = true
    round.cleared = false
    state.phase = 'done'
    return {
      life: -1,
      score: 0,
      clock: 'stop',
      message: '時間到',
      mistakes: word ? [word] : [],
    }
  }

  return noop()
}
