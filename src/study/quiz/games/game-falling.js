// 單字隕石防禦 (falling): multiple Japanese meteors fall simultaneously; the
// player fires the matching Chinese cannon from a 3×3 (up to 9) grid. The view
// drives the fall with a 'tick' action and must stop ticking on unmount/pause.
// Wrong cannon or landing meteors cost a life.
import { pick, shuffled } from './shared.js'

export const usesPool = true
export const usesRng = true

export const CANNON_COUNT = 9
export const MAX_ACTIVE = 3
export const FALL_STEP = 6
export const SPAWN_EVERY_TICKS = 4
export const SPAWN_MIN_Y = 20
const LANES = [0, 1, 2, 3, 4]

export function eligible(faces) {
  const distinctZh = new Set(faces.map((f) => f.zh).filter(Boolean)).size
  if (faces.length < 2 || distinctZh < 2) {
    return { ok: false, reason: '需要至少 2 個不同中文意思的單詞才能產生砲台' }
  }
  return { ok: true, reason: null }
}

function lowestMeteor(meteors) {
  if (!Array.isArray(meteors) || meteors.length === 0) return null
  let best = meteors[0]
  for (let i = 1; i < meteors.length; i += 1) {
    const m = meteors[i]
    if (m.y > best.y || (m.y === best.y && m.id < best.id)) best = m
  }
  return best
}

function buildInitialCannons(words, faces, poolFaces, rng) {
  const seen = new Set()
  const cannons = []
  const addEntry = (word, zh) => {
    if (!zh || seen.has(zh) || cannons.length >= CANNON_COUNT) return
    seen.add(zh)
    cannons.push({ word, zh })
  }

  for (const word of words) addEntry(word, faces[word]?.zh)
  for (const other of shuffled(faces, rng)) addEntry(faces.indexOf(other), other.zh)
  for (const other of shuffled(poolFaces ?? [], rng)) {
    const idx = faces.indexOf(other)
    addEntry(idx, other.zh)
  }

  return shuffled(cannons, rng)
}

function ensureCannonFor(state, wordIndex, faces, rng) {
  const zh = faces[wordIndex]?.zh
  if (!zh) return
  if (state.cannons.some((c) => c.zh === zh)) return
  if (state.cannons.length < CANNON_COUNT) {
    state.cannons.push({ word: wordIndex, zh })
    return
  }
  const activeZhs = new Set(state.meteors.map((m) => faces[m.word]?.zh).filter(Boolean))
  const upcomingZhs = new Set(
    state.words.slice(state.position).map((w) => faces[w]?.zh).filter(Boolean),
  )
  let candidates = state.cannons
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => !activeZhs.has(c.zh) && !upcomingZhs.has(c.zh))
  if (candidates.length === 0) {
    candidates = state.cannons
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => !activeZhs.has(c.zh))
  }
  if (candidates.length === 0) return
  const chosen = pick(candidates, rng)
  state.cannons[chosen.idx] = { word: wordIndex, zh }
}

function spawnOne(round) {
  const state = round.state
  if (state.position >= state.total || state.meteors.length >= MAX_ACTIVE) return false
  const word = state.words[state.position]
  state.position += 1
  const face = pick(['jp', 'kana'], round.rng)
  const usedLanes = new Set(state.meteors.map((m) => m.lane))
  const freeLanes = LANES.filter((l) => !usedLanes.has(l))
  const lane = pick(freeLanes.length ? freeLanes : LANES, round.rng)
  state.meteors.push({ id: state.nextId, word, face, y: 0, lane })
  state.nextId += 1
  state.ticksSinceSpawn = 0
  ensureCannonFor(state, word, round.faces, round.rng)
  state.meteor = lowestMeteor(state.meteors)
  return true
}

function finishRound(round) {
  const state = round.state
  round.done = true
  round.cleared = state.hit >= state.total
  state.phase = 'done'
  state.meteor = null
}

export function create(round, faces, poolFaces, rng) {
  const words = shuffled(faces.map((_f, at) => at), rng)
  round.state = {
    words,
    position: 0,
    resolved: 0,
    total: faces.length,
    hit: 0,
    miss: 0,
    nextId: 1,
    ticksSinceSpawn: 0,
    meteors: [],
    meteor: null,
    cannons: buildInitialCannons(words, faces, poolFaces, rng),
    wrongIndex: null,
    lastShot: null,
    lastImpact: null,
    eventSeq: 0,
    phase: 'play',
  }
  spawnOne(round)
}

export function act(round, action) {
  const state = round.state
  if (state.phase !== 'play') return { life: 0, score: 0, clock: null, message: null }
  if (action.type === 'shoot') {
    const cannon = state.cannons[action.index]
    if (!cannon || state.meteors.length === 0) return { life: 0, score: 0, clock: null, message: null }
    const matching = state.meteors.filter(
      (m) => m.word === cannon.word || round.faces[m.word]?.zh === cannon.zh,
    )
    if (matching.length > 0) {
      const target = lowestMeteor(matching)
      state.meteors = state.meteors.filter((m) => m.id !== target.id)
      state.hit += 1
      state.resolved += 1
      round.streak += 1
      round.flash = null
      state.wrongIndex = null
      state.eventSeq += 1
      state.lastShot = {
        seq: state.eventSeq,
        id: target.id,
        lane: target.lane,
        y: target.y,
        cannonIndex: action.index,
        kind: 'hit',
      }
      if (state.position >= state.total && state.meteors.length === 0) {
        finishRound(round)
        return { life: 0, score: 15 + round.streak, clock: 'stop', message: round.cleared ? '防禦成功' : '防禦結束' }
      }
      if (state.meteors.length === 0) spawnOne(round)
      state.meteor = lowestMeteor(state.meteors)
      return { life: 0, score: 10 + round.streak, clock: 'reset', message: '擊落' }
    }
    round.streak = 0
    round.flash = 'wrong'
    state.wrongIndex = action.index
    state.eventSeq += 1
    state.lastShot = { seq: state.eventSeq, cannonIndex: action.index, kind: 'miss' }
    return {
      life: -1,
      score: 0,
      clock: null,
      message: '打錯砲台',
      mistakes: state.meteor ? [round.faces[state.meteor.word]] : [],
    }
  }
  if (action.type === 'tick') {
    if (state.meteors.length === 0 && state.position >= state.total) {
      return { life: 0, score: 0, clock: null, message: null }
    }
    for (const m of state.meteors) m.y += FALL_STEP
    state.ticksSinceSpawn += 1

    const landed = []
    const alive = []
    for (const m of state.meteors) {
      if (m.y >= 100) landed.push(m)
      else alive.push(m)
    }
    state.meteors = alive

    const mistakes = landed.map((m) => round.faces[m.word]).filter(Boolean)
    if (landed.length > 0) {
      state.resolved += landed.length
      state.miss += landed.length
      round.streak = 0
      round.flash = 'wrong'
      state.eventSeq += 1
      state.lastImpact = {
        seq: state.eventSeq,
        items: landed.map((m) => ({ id: m.id, lane: m.lane, y: 100 })),
      }
    }

    if (state.position >= state.total && state.meteors.length === 0) {
      finishRound(round)
      return {
        life: -landed.length,
        score: 0,
        clock: 'stop',
        message: round.cleared ? '防禦成功' : '防禦結束',
        mistakes,
      }
    }

    const canSpawn =
      state.position < state.total &&
      (state.meteors.length === 0 ||
        (state.meteors.length < MAX_ACTIVE &&
          state.ticksSinceSpawn >= SPAWN_EVERY_TICKS &&
          state.meteors.every((m) => m.y >= SPAWN_MIN_Y)))
    if (canSpawn) spawnOne(round)

    state.meteor = lowestMeteor(state.meteors)
    if (landed.length > 0) {
      return { life: -landed.length, score: 0, clock: null, message: '隕石落地', mistakes }
    }
    return { life: 0, score: 0, clock: null, message: null }
  }
  if (action.type === 'timeout') {
    round.done = true
    round.cleared = false
    state.phase = 'done'
    return {
      life: -1,
      score: 0,
      clock: 'stop',
      message: '時間到',
      mistakes: state.meteors.map((m) => round.faces[m.word]).filter(Boolean),
    }
  }
  return { life: 0, score: 0, clock: null, message: null }
}
