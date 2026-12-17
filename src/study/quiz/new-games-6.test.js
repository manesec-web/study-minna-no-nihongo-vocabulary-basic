import { describe, expect, it } from 'vitest'
import { act, createRound } from './engine.js'
import { evaluateEligibility } from './eligibility.js'
import { applyHint, hintRule } from './hint.js'
import { roundProgress } from './progress.js'
import { attachHorizontalInput } from './horizontal-input.js'

const WORDS = [
  { japanese: 'たべます', kanji: '食べます', chinese: '吃' },
  { japanese: 'のみます', kanji: '飲みます', chinese: '喝' },
  { japanese: 'かいます', kanji: '買います', chinese: '買' },
  { japanese: 'いきます', kanji: '行きます', chinese: '去' },
  { japanese: 'かお', kanji: '顔', chinese: '臉' },
  { japanese: 'おかね', kanji: 'お金', chinese: '錢' },
]

function lib(count = WORDS.length) {
  const vols = WORDS.slice(0, count)
  return {
    getVols: (lesson) => (lesson === 1 ? vols : []),
    entry: ({ lesson, index }) => (lesson === 1 ? vols[index] ?? null : null),
  }
}

function refs(n) {
  return Array.from({ length: n }, (_v, index) => ({ lesson: 1, index }))
}

const zeroRandom = () => 0

describe('5 arcade quiz modes', () => {
  it('evaluates eligibility cleanly for minimal and valid pools', () => {
    const empty = evaluateEligibility(lib(0), [])
    const single = evaluateEligibility(lib(1), [1])
    const valid = evaluateEligibility(lib(6), [1])

    for (const mode of ['shooter', 'runner', 'miner', 'claw']) {
      expect(empty[mode].ok, `${mode} empty`).toBe(false)
      expect(single[mode].ok, `${mode} single`).toBe(false)
      expect(valid[mode].ok, `${mode} valid`).toBe(true)
    }

    expect(empty.catcher.ok).toBe(false)
    expect(valid.catcher.ok).toBe(true)
  })

  it('shooter: moves across 5 lanes, shoots blank/wrong/correct enemies, handles breach and timeout', () => {
    const round = createRound('shooter', refs(3), lib(6), refs(6), zeroRandom, 10)
    expect(round.state.playerLane).toBe(2)
    expect(round.state.enemies.length).toBeGreaterThanOrEqual(2)

    act(round, { type: 'move', value: 'left' })
    expect(round.state.playerLane).toBe(1)
    act(round, { type: 'move', value: 10 })
    expect(round.state.playerLane).toBe(4)

    // Blank lane shot costs no life
    const emptyLane = [0, 1, 2, 3, 4].find((l) => !round.state.enemies.some((e) => e.lane === l))
    if (emptyLane != null) {
      act(round, { type: 'move', value: emptyLane })
      const blankEv = act(round, { type: 'shoot' })
      expect(blankEv.life).toBe(0)
      expect(blankEv.score).toBe(0)
      expect(round.state.lastShot.kind).toBe('blank')
    }

    // Wrong enemy costs a life and removes that saucer without advancing wave
    const wrong = round.state.enemies.find((e) => !e.correct)
    act(round, { type: 'move', value: wrong.lane })
    const wrongEv = act(round, { type: 'shoot' })
    expect(wrongEv.life).toBe(-1)
    expect(wrongEv.mistakes.length).toBe(1)
    expect(round.state.enemies.some((e) => e.id === wrong.id)).toBe(false)

    // Hint points at correct enemy lane
    const hint = applyHint(round)
    const target = round.state.enemies.find((e) => e.correct)
    expect(hint).toEqual({ kind: 'index', index: target.lane })

    // Hit target advances wave and progress
    act(round, { type: 'move', value: target.lane })
    const hitEv = act(round, { type: 'shoot' })
    expect(hitEv.life).toBe(0)
    expect(hitEv.score).toBeGreaterThan(0)
    expect(hitEv.clock).toBe('reset')
    expect(roundProgress(round)).toBe(33)

    // Tick wave until breach costs a life and resolves wave
    for (let i = 0; i < 15; i += 1) {
      const ev = act(round, { type: 'tick' })
      if (ev.life < 0) break
    }
    expect(round.state.resolved).toBe(2)

    // Timeout ends round
    const timeoutEv = act(round, { type: 'timeout' })
    expect(timeoutEv.life).toBe(-1)
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(false)
  })

  it('runner: switches 3 lanes, dashes through gates, clears all waves', () => {
    const round = createRound('runner', refs(2), lib(6), refs(6), zeroRandom, 10)
    expect(round.state.playerLane).toBe(1)
    expect(round.state.lanes.length).toBe(3)

    act(round, { type: 'move', value: 'left' })
    expect(round.state.playerLane).toBe(0)
    act(round, { type: 'move', value: 'right' })
    expect(round.state.playerLane).toBe(1)

    // Wrong lane crash
    const wrongLane = round.state.lanes.findIndex((l) => !l.correct)
    act(round, { type: 'move', value: wrongLane })
    const crashEv = act(round, { type: 'dash' })
    expect(crashEv.life).toBe(-1)
    expect(crashEv.mistakes.length).toBe(1)
    expect(round.state.resolved).toBe(1)
    expect(roundProgress(round)).toBe(50)

    // Tick final gate into correct lane
    const hint = applyHint(round)
    expect(hint).toEqual({ kind: 'index', index: round.state.correctLane })
    act(round, { type: 'move', value: round.state.correctLane })
    let winEv = null
    for (let i = 0; i < 10; i += 1) {
      const ev = act(round, { type: 'tick' })
      if (round.done) {
        winEv = ev
        break
      }
    }
    expect(round.done).toBe(true)
    expect(winEv.life).toBe(0)
    expect(winEv.score).toBeGreaterThan(0)
    expect(roundProgress(round)).toBe(100)
  })

  it('catcher: spawns needed kana apple, catches word in order, penalizes wrong kana', () => {
    const round = createRound('catcher', refs(2), lib(2), refs(2), zeroRandom, 10)
    expect(round.state.apples.length).toBe(1)
    const firstWord = round.state.queue[0]
    const chars = Array.from(firstWord.inputKana ?? firstWord.kana)

    for (let step = 0; step < chars.length; step += 1) {
      const needed = chars[step]
      const hint = applyHint(round)
      expect(hint.kind).toBe('kana')
      expect(hint.char).toBe(needed)
      const apple = round.state.apples.find((a) => a.char === needed)
      expect(apple).toBeTruthy()
      act(round, { type: 'move', value: apple.lane })
      let caught = false
      for (let t = 0; t < 12; t += 1) {
        const ev = act(round, { type: 'tick' })
        if (ev.score > 0) {
          caught = true
          break
        }
      }
      expect(caught).toBe(true)
    }

    expect(round.state.position).toBe(1)
    expect(roundProgress(round)).toBe(50)

    // Inject wrong apple at playerLane & catch it
    round.state.apples = [{ id: 999, lane: round.state.playerLane, y: 80, char: 'ん', isTarget: false }]
    const badEv = act(round, { type: 'tick' })
    expect(badEv.life).toBe(-1)
    expect(badEv.mistakes.length).toBe(1)

    const timeoutEv = act(round, { type: 'timeout' })
    expect(timeoutEv.life).toBe(-1)
    expect(round.done).toBe(true)
  })

  it('miner: swings pendulum, allows empty cast, retries wrong nugget, hints, mines gold, and reveals on timeout', () => {
    const round = createRound('miner', refs(2), lib(6), refs(6), zeroRandom, 10)
    expect(round.state.gold).toBe(0)
    expect(round.state.angle).toBe(-54)
    expect(round.state.question.choices.length).toBe(5)
    expect(hintRule(round).active).toBe(true)

    // Pendulum sweeps across [-54, 54] and bounces
    for (let i = 0; i < 18; i += 1) act(round, { type: 'tick' })
    expect(round.state.angle).toBe(54)
    act(round, { type: 'tick' })
    expect(round.state.angle).toBe(48)

    // Empty cast between nuggets costs no life
    act(round, { type: 'move', value: 2 })
    act(round, { type: 'move', value: 'right' })
    act(round, { type: 'move', value: 'right' })
    expect(round.state.aimedIndex).toBeNull()
    const emptyEv = act(round, { type: 'cast' })
    expect(emptyEv.life).toBe(0)
    expect(emptyEv.score).toBe(0)
    expect(round.state.lastCast.kind).toBe('empty')
    expect(round.state.phase).toBe('play')

    // Wrong nugget costs a life and allows instant retry
    const wrongIdx = round.state.question.choices.findIndex((c) => !c.correct)
    act(round, { type: 'move', value: wrongIdx })
    const wrongEv = act(round, { type: 'cast' })
    expect(wrongEv.life).toBe(-1)
    expect(wrongEv.mistakes.length).toBe(1)
    expect(round.state.phase).toBe('play')
    expect(round.state.gold).toBe(0)
    expect(round.state.wrongIndices).toContain(wrongIdx)

    // Re-casting disabled nugget is a noop
    expect(act(round, { type: 'cast', index: wrongIdx }).life).toBe(0)

    const hint = applyHint(round)
    expect(hint).toEqual({ kind: 'index', index: round.state.question.correctIndex })

    const goodEv = act(round, { type: 'cast', index: round.state.question.correctIndex })
    expect(goodEv.life).toBe(0)
    expect(goodEv.score).toBeGreaterThan(0)
    expect(round.state.gold).toBeGreaterThan(0)
    expect(round.state.phase).toBe('correct')
    expect(hintRule(round).active).toBe(false)

    act(round, { type: 'next' })
    expect(round.state.index).toBe(1)
    expect(roundProgress(round)).toBe(50)

    const timeoutEv = act(round, { type: 'timeout' })
    expect(timeoutEv.life).toBe(-1)
    expect(round.state.phase).toBe('reveal')
    act(round, { type: 'confirm' })
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
    expect(roundProgress(round)).toBe(100)
  })

  it('claw: oscillates claw across 5 slots, moves, retries wrong slot, grabs prize', () => {
    const round = createRound('claw', refs(2), lib(6), refs(6), zeroRandom, 10)
    expect(round.state.clawSlot).toBe(0)
    expect(round.state.question.choices.length).toBe(5)

    // Oscillate right then bounce back
    for (let i = 0; i < 4; i += 1) act(round, { type: 'tick' })
    expect(round.state.clawSlot).toBe(4)
    act(round, { type: 'tick' })
    expect(round.state.clawSlot).toBe(3)

    const wrongIdx = round.state.question.choices.findIndex((c) => !c.correct)
    act(round, { type: 'move', value: wrongIdx })
    const missEv = act(round, { type: 'grab' })
    expect(missEv.life).toBe(-1)
    expect(round.state.phase).toBe('play')
    expect(round.state.wrongIndices).toContain(wrongIdx)

    const hint = applyHint(round)
    expect(hint).toEqual({ kind: 'index', index: round.state.question.correctIndex })

    const hitEv = act(round, { type: 'grab', index: round.state.question.correctIndex })
    expect(hitEv.score).toBeGreaterThan(0)
    expect(round.state.phase).toBe('correct')

    act(round, { type: 'next' })
    act(round, { type: 'grab', index: round.state.question.correctIndex })
    act(round, { type: 'next' })
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
  })

  it('attachHorizontalInput is SSR-safe when window is undefined', () => {
    const detach = attachHorizontalInput(null, { onLeft: () => {}, onRight: () => {} })
    expect(typeof detach).toBe('function')
    detach()
  })
})
