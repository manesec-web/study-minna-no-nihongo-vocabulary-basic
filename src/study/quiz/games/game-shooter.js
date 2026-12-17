// 太空射擊 (shooter): 5-lane vertical space shooter. Prompt shows target zh;
// enemy saucers descend in distinct lanes carrying jp/kana words. Pilot moves
// horizontally across lanes 0..4 and fires straight up.
import { faceOf, noop, pick, sameRef, shuffled } from './shared.js'

export const usesPool = true
export const usesRng = true

export const LANE_COUNT = 5
export const WAVE_STEP = 8

export function eligible(faces) {
  const distinctZh = new Set(faces.map((f) => f.zh).filter(Boolean)).size
  const distinctJp = new Set(faces.map((f) => f.jp).filter(Boolean)).size
  if (faces.length < 2 || (distinctZh < 2 && distinctJp < 2)) {
    return { ok: false, reason: '需要至少 2 個不同單詞才能產生敵機編隊' }
  }
  return { ok: true, reason: null }
}

function clampLane(lane) {
  return Math.max(0, Math.min(LANE_COUNT - 1, lane))
}

function buildWave(round) {
  const state = round.state
  const wordIndex = state.words[state.position]
  const targetWord = round.faces[wordIndex]
  const face = pick(['jp', 'kana'], round.rng)
  const targetText = faceOf(targetWord, face)
  const seen = new Set([targetText])
  const distractors = []

  const candidates = shuffled([...(round.poolFaces ?? []), ...round.faces], round.rng)
  for (const other of candidates) {
    if (sameRef(other.ref, targetWord.ref)) continue
    const text = faceOf(other, face)
    if (!text || seen.has(text)) continue
    seen.add(text)
    distractors.push({ word: round.faces.indexOf(other), text })
    if (distractors.length >= 3) break
  }

  const enemyCount = Math.min(LANE_COUNT, 1 + distractors.length)
  const lanes = shuffled([0, 1, 2, 3, 4], round.rng).slice(0, enemyCount)
  const entries = [
    { word: wordIndex, text: targetText, correct: true },
    ...distractors.map((d) => ({ word: d.word, text: d.text, correct: false })),
  ]
  const shuffledEntries = shuffled(entries, round.rng)
  state.enemies = lanes.map((lane, i) => ({
    id: state.nextId++,
    lane,
    word: shuffledEntries[i].word,
    text: shuffledEntries[i].text,
    correct: shuffledEntries[i].correct,
    wrongHit: false,
  }))
  state.waveY = 0
  state.targetWord = wordIndex
  state.targetFace = face
}

function finishRound(round) {
  const state = round.state
  round.done = true
  round.cleared = state.hit >= state.total
  state.phase = 'done'
  state.enemies = []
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
    nextId: 1,
    playerLane: 2,
    waveY: 0,
    enemies: [],
    targetWord: 0,
    targetFace: 'jp',
    lastShot: null,
    lastImpact: null,
    eventSeq: 0,
    phase: 'play',
  }
  buildWave(round)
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

  if (action.type === 'shoot') {
    const lane = state.playerLane
    const enemy = state.enemies.find((e) => e.lane === lane)
    state.eventSeq += 1
    if (!enemy) {
      state.lastShot = { seq: state.eventSeq, lane, y: 0, kind: 'blank' }
      return noop()
    }
    if (enemy.correct) {
      state.hit += 1
      state.resolved += 1
      state.position += 1
      round.streak += 1
      round.flash = null
      state.lastShot = { seq: state.eventSeq, id: enemy.id, lane, y: state.waveY, kind: 'hit' }
      if (state.resolved >= state.total) {
        finishRound(round)
        return {
          life: 0,
          score: 15 + round.streak,
          clock: 'stop',
          message: round.cleared ? '防禦成功' : '防禦結束',
        }
      }
      buildWave(round)
      return { life: 0, score: 10 + round.streak, clock: 'reset', message: '擊墜' }
    }
    // Wrong enemy: lose a life, mark/remove wrong saucer, keep wave active.
    round.streak = 0
    round.flash = 'wrong'
    state.enemies = state.enemies.filter((e) => e.id !== enemy.id)
    state.lastShot = { seq: state.eventSeq, id: enemy.id, lane, y: state.waveY, kind: 'miss' }
    const target = round.faces[state.targetWord]
    return {
      life: -1,
      score: 0,
      clock: null,
      message: '打錯目標',
      mistakes: target ? [target] : [],
    }
  }

  if (action.type === 'tick') {
    state.waveY += WAVE_STEP
    if (state.waveY < 100) return noop()

    // Wave breached defenses
    const target = round.faces[state.targetWord]
    const mistakes = target ? [target] : []
    state.miss += 1
    state.resolved += 1
    state.position += 1
    round.streak = 0
    round.flash = 'wrong'
    state.eventSeq += 1
    state.lastImpact = {
      seq: state.eventSeq,
      items: state.enemies.map((e) => ({ id: e.id, lane: e.lane, y: 100 })),
    }
    if (state.resolved >= state.total) {
      finishRound(round)
      return {
        life: -1,
        score: 0,
        clock: 'stop',
        message: '防線突破',
        mistakes,
      }
    }
    buildWave(round)
    return { life: -1, score: 0, clock: null, message: '防線突破', mistakes }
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
