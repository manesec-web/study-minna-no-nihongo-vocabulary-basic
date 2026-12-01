import { describe, expect, it } from 'vitest'
import { act, createRound } from './engine.js'
import { evaluateEligibility } from './eligibility.js'
import { colorGuess } from './games/game-wordle.js'
import { buildKanaPad, KANA_CORE } from './games/shared.js'
import { COLS, DISTRACTOR_MAX, DISTRACTOR_MIN, ROWS, START_LENGTH } from './games/game-snake.js'
import { CANNON_COUNT, MAX_ACTIVE, SPAWN_EVERY_TICKS } from './games/game-falling.js'

const WORDS = [
  { japanese: 'たべます', kanji: '食べます', chinese: '吃' },
  { japanese: 'のみます', kanji: '飲みます', chinese: '喝' },
  { japanese: 'かいます', kanji: '買います', chinese: '買' },
  { japanese: 'いきます', kanji: '行きます', chinese: '去' },
  { japanese: 'かお', kanji: '顔', chinese: '臉' },
  { japanese: 'おかね', kanji: 'お金', chinese: '錢' },
  { japanese: 'かみ', kanji: '髪', chinese: '頭髮' },
  { japanese: 'ねこ', kanji: '猫', chinese: '貓' },
  { japanese: 'いぬ', kanji: '犬', chinese: '狗' },
  { japanese: 'みみ', kanji: '耳', chinese: '耳朵' },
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

// A tiny deterministic LCG so generated boards are repeatable but not degenerate
// (a constant 0 rng would always probe the same cell).
function seeded(seed) {
  let value = seed
  return () => {
    value = (value * 9301 + 0.49297) % 1
    return value
  }
}

const CROSS_WORDS = [
  { japanese: 'どうやって', kanji: null, chinese: '怎樣，如何' },
  { japanese: 'どの', kanji: null, chinese: '哪個～（用於三者或以上）' },
  { japanese: 'やめます', kanji: null, chinese: '辭職，停止，放棄' },
  { japanese: 'のります', kanji: null, chinese: '搭乘〔電車〕' },
  { japanese: 'てら', kanji: null, chinese: '寺廟' },
  { japanese: 'のりかえます', kanji: null, chinese: '換車' },
]

function crossLib() {
  const vols = CROSS_WORDS
  return {
    getVols: (lesson) => (lesson === 1 ? vols : []),
    entry: ({ lesson, index }) => (lesson === 1 ? vols[index] ?? null : null),
  }
}

function seqRandom(values) {
  let index = 0
  return () => values[index++ % values.length]
}

describe('new quiz modes', () => {
  it('all 24 concrete modes are registered and evaluable', () => {
    const eligibility = evaluateEligibility(lib(), [1])
    expect(Object.keys(eligibility).length).toBe(24)
    for (const mode of Object.keys(eligibility)) {
      expect(eligibility[mode]).toHaveProperty('ok')
      expect(eligibility[mode]).toHaveProperty('reason')
    }
  })

  it('swipe judges a true pairing, pauses, and advances on quiz.next', () => {
    const round = createRound('swipe', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(round.state.question).toBeTruthy()
    const value = round.state.question.isMatch
    const event = act(round, { type: 'judge', value })
    expect(event.life).toBe(0)
    expect(event.score).toBeGreaterThan(0)
    expect(round.state.phase).toBe('correct')
    expect(round.state.position).toBe(0)
    act(round, { type: 'next' })
    expect(round.state.position).toBe(1)
    expect(round.state.phase).toBe('ask')
  })

  it('swipe wrong judgement loses a life, shows the wrong phase, and advances on quiz.next', () => {
    const round = createRound('swipe', refs(6), lib(), refs(6), zeroRandom, 0)
    const wrong = !round.state.question.isMatch
    const event = act(round, { type: 'judge', value: wrong })
    expect(event.life).toBe(-1)
    expect(round.state.phase).toBe('wrong')
    act(round, { type: 'next' })
    expect(round.state.phase).toBe('ask')
    expect(round.state.position).toBe(1)
  })

  it('oddone plays faces.length steps, disables wrong taps for retry, and has one mismatched group per question', () => {
    const round = createRound('oddone', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(round.state.total).toBe(6)
    expect(round.state.groups.length).toBe(4)
    expect(round.state.oddIndex).toBeGreaterThanOrEqual(0)
    const wrong = (round.state.oddIndex + 1) % 4
    const wrongEv = act(round, { type: 'tap', index: wrong })
    expect(wrongEv.life).toBe(-1)
    expect(round.state.phase).toBe('ask')
    expect(round.state.wrongIndices).toEqual([wrong])
    const event = act(round, { type: 'tap', index: round.state.oddIndex })
    expect(event.life).toBe(0)
    expect(event.score).toBeGreaterThan(0)
    expect(round.state.played).toBe(1)
    expect(round.state.wrongIndices).toEqual([])
    expect(round.done).toBe(false)
  })

  it('fillblank offers eight unique options, disables wrong picks for retry, and accepts the missing grapheme', () => {
    const round = createRound(
      'fillblank',
      refs(6),
      lib(),
      refs(6),
      seqRandom([0.1, 0.3, 0.5, 0.7, 0.9, 0.2, 0.4, 0.6, 0.8]),
      0,
    )
    expect(round.state.options.length).toBe(8)
    expect(new Set(round.state.options).size).toBe(8)
    const correct = round.state.options.indexOf(round.state.correct)
    expect(correct).toBeGreaterThanOrEqual(0)
    const wrong = (correct + 1) % round.state.options.length
    const wrongEv = act(round, { type: 'choose', index: wrong })
    expect(wrongEv.life).toBe(-1)
    expect(round.state.phase).toBe('ask')
    expect(round.state.wrongIndices).toEqual([wrong])
    const event = act(round, { type: 'choose', index: correct })
    expect(event.life).toBe(0)
    expect(event.score).toBeGreaterThan(0)
    expect(round.state.wrongIndices).toEqual([])
  })

  it('wordle colours repeated kana with the two-pass rule', () => {
    expect(colorGuess('たべる', 'たべる')).toEqual(['green', 'green', 'green'])
    expect(colorGuess('たべる', 'るべた')).toEqual(['yellow', 'green', 'yellow'])
  })

  it('wordle plays faces.length words, advances on win or reveal confirm, and rejects wrong length', () => {
    const round = createRound('wordle', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(round.state.total).toBe(6)
    const target = round.state.target
    // A too-short submit does not consume a guess.
    act(round, { type: 'input', value: target[0] })
    act(round, { type: 'submit' })
    expect(round.state.guesses.length).toBe(0)
    // Backspace, type the full target, and submit -> advances to question 2.
    act(round, { type: 'backspace' })
    for (const ch of target) act(round, { type: 'input', value: ch })
    act(round, { type: 'submit' })
    expect(round.state.index).toBe(1)
    expect(round.done).toBe(false)

    // Exhausting guesses on word 2 triggers reveal; confirm counts as a step and advances.
    const wrongChar = round.state.target[0] === 'あ' ? 'い' : 'あ'
    const wrongGuess = wrongChar.repeat(round.state.length)
    for (let g = 0; g < round.state.maxGuesses; g += 1) {
      for (const ch of wrongGuess) act(round, { type: 'input', value: ch })
      act(round, { type: 'submit' })
    }
    expect(round.state.phase).toBe('reveal')
    act(round, { type: 'confirm' })
    expect(round.state.index).toBe(2)

    // Finish remaining words.
    for (let w = 2; w < 6; w += 1) {
      for (const ch of round.state.target) act(round, { type: 'input', value: ch })
      act(round, { type: 'submit' })
    }
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
  })

  it('the kana pad is 6×6 (36 keys) and always carries every kana of the answer', () => {
    expect(new Set(buildKanaPad('')).size).toBe(36)
    // Kana outside the 36 most common ones are swapped into the tail; the
    // leading keys keep their place from round to round.
    const pad = buildKanaPad('ぬのへ')
    expect(pad.length).toBe(36)
    expect(new Set(pad).size).toBe(36)
    for (const ch of 'ぬのへ') expect(pad).toContain(ch)
    expect(pad.slice(0, 33)).toEqual(Array.from(KANA_CORE).slice(0, 33))
    expect(Array.from(KANA_CORE).length).toBe(36)

    const wordle = createRound('wordle', refs(10), lib(), refs(10), () => 0.5, 0)
    expect(wordle.state.pad.length).toBe(36)
    for (const ch of Array.from(wordle.state.target)) expect(wordle.state.pad).toContain(ch)

    const hangman = createRound('hangman', refs(10), lib(), refs(10), () => 0.5, 0)
    expect(hangman.state.pad.length).toBe(25)
    expect(new Set(hangman.state.pad).size).toBe(25)
    for (const ch of hangman.state.target) expect(hangman.state.pad).toContain(ch)
  })

  it('crossword builds a connected 4+ word layout and can be completed', () => {
    const round = createRound(
      'crossword',
      refs(6),
      crossLib(),
      refs(6),
      () => 0.9,
      0,
    )
    expect(round.state.layout).toBeTruthy()
    expect(round.state.layout.words.length).toBeGreaterThanOrEqual(4)
    const layout = round.state.layout
    for (let row = 0; row < layout.cells.length; row += 1) {
      for (let col = 0; col < layout.cells[row].length; col += 1) {
        const cell = layout.cells[row][col]
        if (!cell.char) continue
        act(round, { type: 'tap', value: { row, col } })
        act(round, { type: 'input', value: cell.char })
      }
    }
    const event = act(round, { type: 'check' })
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
    expect(event.score).toBeGreaterThan(0)
  })

  it('crossword starts playable for ordinary verbs that share a trailing ます', () => {
    const round = createRound('crossword', refs(10), lib(), refs(10), () => 0.37, 0)
    expect(round.done).toBe(false)
    expect(round.state.phase).toBe('play')
    expect(round.state.layout).toBeTruthy()
    expect(round.state.layout.words.length).toBeGreaterThanOrEqual(4)
    const playable = round.state.layout.cells.flat().filter((cell) => cell.char)
    expect(playable.length).toBeGreaterThanOrEqual(8)
    expect(playable.every((cell) => !cell.filled)).toBe(true)
    // Hint indices must point into the packed layout.words list.
    for (const cell of playable) {
      expect(cell.words.length).toBeGreaterThan(0)
      for (const index of cell.words) {
        expect(round.state.layout.words[index]).toBeTruthy()
        expect(round.state.layout.words[index].zh).toBeTruthy()
      }
    }
  })

  it('snake lays a fine, mostly empty grid with the word along a reserved walk', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), seeded(0.42), 0)
    expect(round.state.phase).toBe('play')
    const state = round.state
    expect(state.grid.length).toBe(COLS * ROWS)
    expect(state.grid.length).toBeGreaterThan(200)
    const filled = state.grid.filter(Boolean)
    // Most cells are empty path space, not a wall of kana.
    expect(filled.length).toBeLessThan(state.grid.length / 4)
    const word = state.queue[0]
    const chars = Array.from(word.kana)
    expect(state.targets.length).toBe(chars.length)
    expect(state.targets.map((at) => state.grid[at].char)).toEqual(chars)
    expect(state.foodAt).toBe(state.targets[0])
    const distractors = filled.filter((cell) => !cell.target)
    expect(distractors.length).toBeGreaterThanOrEqual(DISTRACTOR_MIN)
    expect(distractors.length).toBeLessThanOrEqual(DISTRACTOR_MAX)
    for (const cell of distractors) {
      expect(chars, `distractor ${cell.char}`).not.toContain(cell.char)
    }
    // No kana sits on the reserved walk between the targets, nor under the
    // snake, so the route is open.
    for (const at of [...state.route, ...state.snake]) {
      if (state.targets.includes(at)) continue
      expect(state.grid[at], `cell ${at} on the route`).toBeNull()
    }
    expect(state.snake.length).toBe(START_LENGTH)
    expect(state.dir).toBe('right')
  })

  it('snake finishes the word by following its reserved route without resetting map or size', () => {
    for (const seed of [0, 0.37, 0.91]) {
      const round = createRound('snake', refs(6), lib(), refs(6), seeded(seed), 0)
      const state = round.state
      const chars = Array.from(state.queue[0].kana)
      const route = [...state.route]
      route.forEach((at) => {
        const head = state.snake[0]
        const dr = Math.floor(at / COLS) - Math.floor(head / COLS)
        const dc = (at % COLS) - (head % COLS)
        const dir = dr < 0 ? 'up' : dr > 0 ? 'down' : dc < 0 ? 'left' : 'right'
        act(round, { type: 'dir', value: dir })
        const event = act(round, { type: 'tick' })
        expect(event.life, `seed ${seed} at ${at}: ${event.message}`).toBe(0)
        expect(state.snake[0]).toBe(at)
      })
      expect(state.position).toBe(1)
      expect(round.done).toBe(false)
      // Snake kept its grown length and position across the word boundary.
      expect(state.snake.length).toBe(START_LENGTH + chars.length)
      // The eaten word's kana stayed gone through the whole walk: every tick
      // that reached a target scored, and none cost a life or a respawn.
      expect(round.streak).toBe(chars.length)
      // Next word's targets are present on the grid with matching foodAt and safe distractors.
      const nextChars = Array.from(state.queue[1].kana)
      expect(state.targets.length).toBe(nextChars.length)
      expect(state.targets.map((idx) => state.grid[idx].char)).toEqual(nextChars)
      expect(state.foodAt).toBe(state.targets[0])
      for (const cell of state.grid.filter((c) => c && !c.target)) {
        expect(nextChars).not.toContain(cell.char)
      }
    }
  })

  it('snake keeps existing non-conflicting distractors when adding the next word', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), seeded(0.42), 0)
    const state = round.state
    const nextChars = new Set(Array.from(state.queue[1].kana))
    const preserved = []
    state.grid.forEach((cell, idx) => {
      if (cell && !cell.target && !nextChars.has(cell.char)) preserved.push({ idx, char: cell.char })
    })
    expect(preserved.length).toBeGreaterThan(0)

    for (const at of [...state.route]) {
      const head = state.snake[0]
      const dr = Math.floor(at / COLS) - Math.floor(head / COLS)
      const dc = (at % COLS) - (head % COLS)
      const dir = dr < 0 ? 'up' : dr > 0 ? 'down' : dc < 0 ? 'left' : 'right'
      act(round, { type: 'dir', value: dir })
      act(round, { type: 'tick' })
    }

    expect(state.position).toBe(1)
    for (const item of preserved) {
      expect(state.grid[item.idx]).toEqual({ char: item.char, target: false })
    }
  })

  it('snake replaces existing distractors when the map is full for the next word', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), seeded(0.42), 0)
    const state = round.state
    const word1Chars = new Set(Array.from(state.queue[0].kana))
    const safeChar = Array.from('あいうえおかきくけこさしすせそ').find((ch) => !word1Chars.has(ch))
    const routeSet = new Set(state.route)
    const snakeSet = new Set(state.snake)

    // Fill every empty cell off the reserved route and snake so the board is saturated
    // right as word 1 finishes.
    for (let i = 0; i < state.grid.length; i += 1) {
      if (!state.grid[i] && !routeSet.has(i) && !snakeSet.has(i)) {
        state.grid[i] = { char: safeChar, target: false }
      }
    }

    for (const at of [...state.route]) {
      const head = state.snake[0]
      const dr = Math.floor(at / COLS) - Math.floor(head / COLS)
      const dc = (at % COLS) - (head % COLS)
      const dir = dr < 0 ? 'up' : dr > 0 ? 'down' : dc < 0 ? 'left' : 'right'
      act(round, { type: 'dir', value: dir })
      act(round, { type: 'tick' })
    }

    expect(state.position).toBe(1)
    const nextChars = Array.from(state.queue[1].kana)
    expect(state.targets.length).toBe(nextChars.length)
    expect(state.targets.map((idx) => state.grid[idx].char)).toEqual(nextChars)
    expect(state.foodAt).toBe(state.targets[0])
    const postSnakeSet = new Set(state.snake)
    for (const idx of state.targets) {
      expect(postSnakeSet.has(idx)).toBe(false)
    }
    for (const cell of state.grid.filter((c) => c && !c.target)) {
      expect(nextChars).not.toContain(cell.char)
    }
  })

  it('snake self-collision relocates any target sitting under startCells', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), seeded(0.42), 0)
    const state = round.state
    const startHead = 2 * COLS + START_LENGTH
    // Place the active target right on the start head cell, then move the snake
    // onto its own body to force a reset.
    const oldTarget = state.targets[0]
    const targetCell = state.grid[oldTarget]
    state.grid[oldTarget] = null
    state.grid[startHead] = targetCell
    state.targets[0] = startHead
    state.foodAt = startHead

    // Move snake away and loop into itself: start at row 2 col 3, make a 2x2 self-crash
    // by growing or placing body at next cell.
    state.snake = [5 * COLS + 5, 5 * COLS + 6, 6 * COLS + 6, 6 * COLS + 5, 5 * COLS + 5]
    state.dir = 'down'
    state.snake = [5 * COLS + 5, 5 * COLS + 4, 6 * COLS + 4, 6 * COLS + 5]
    const event = act(round, { type: 'tick' })
    expect(event.life).toBe(-1)
    expect(state.grid[startHead]).toBeNull()
    expect(state.targets[0]).not.toBe(startHead)
    expect(state.grid[state.targets[0]]).toEqual(targetCell)
    expect(state.foodAt).toBe(state.targets[0])
  })

  it('snake eats a wrong kana: shrinks, queues it, and it returns in an empty cell', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), zeroRandom, 0)
    const state = round.state
    const chars = Array.from(state.queue[0].kana)
    const wrong = Array.from('あいうえおかきくけこ').find((ch) => !chars.includes(ch))
    const ahead = state.snake[0] + 1
    state.grid[ahead] = { char: wrong, target: false }
    const event = act(round, { type: 'tick' })
    expect(event.life).toBe(0)
    expect(event.respawn).toBe(true)
    expect(state.snake.length).toBe(START_LENGTH - 1)
    expect(state.snake[0]).toBe(ahead)
    expect(state.grid[ahead]).toBeNull()
    expect(state.respawn).toEqual([wrong])

    // The view's delayed dispatch brings it back somewhere empty.
    const before = state.grid.filter(Boolean).length
    act(round, { type: 'respawn' })
    expect(state.respawn).toEqual([])
    expect(state.grid.filter(Boolean).length).toBe(before + 1)
    const back = state.grid.findIndex((cell) => cell?.char === wrong)
    expect(back).toBeGreaterThanOrEqual(0)
    expect(state.snake.includes(back)).toBe(false)
    act(round, { type: 'respawn' }) // nothing queued: a no-op
    expect(state.grid.filter(Boolean).length).toBe(before + 1)
  })

  it('snake wraps through the right wall and re-enters from the left', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), zeroRandom, 0)
    const state = round.state
    const row = 2
    // Clear the kana along the straight rightward path up to and through the
    // wrap re-entry cell so every tick is a plain move.
    for (let col = START_LENGTH + 1; col < COLS; col += 1) state.grid[row * COLS + col] = null
    state.grid[row * COLS] = null
    const steps = (COLS - 1) - START_LENGTH + 1
    for (let i = 0; i < steps; i += 1) {
      const event = act(round, { type: 'tick' })
      expect(event.life).toBe(0)
    }
    expect(state.snake[0]).toBe(row * COLS)
  })

  it('falling shoots the matching cannon, supports 9 cannons and multiple simultaneous meteors, and resolves landings', () => {
    const round = createRound('falling', refs(10), lib(10), refs(10), seeded(0.31), 0)
    expect(round.state.cannons.length).toBe(CANNON_COUNT)
    expect(round.state.meteors.length).toBe(1)

    // Tick enough times to spawn a 2nd and 3rd meteor in distinct lanes.
    for (let t = 0; t < SPAWN_EVERY_TICKS * 2; t += 1) {
      act(round, { type: 'tick' })
    }
    expect(round.state.meteors.length).toBeGreaterThanOrEqual(2)
    expect(round.state.meteors.length).toBeLessThanOrEqual(MAX_ACTIVE)
    const lanes = round.state.meteors.map((m) => m.lane)
    expect(new Set(lanes).size).toBe(lanes.length)

    // Every active meteor has a matching Chinese cannon on the 3×3 grid.
    for (const m of round.state.meteors) {
      const zh = round.faces[m.word].zh
      expect(round.state.cannons.some((c) => c.zh === zh)).toBe(true)
    }

    // Wrong cannon loses a life without clearing active meteors.
    const activeZhs = new Set(round.state.meteors.map((m) => round.faces[m.word].zh))
    const wrongIdx = round.state.cannons.findIndex((c) => !activeZhs.has(c.zh))
    const missEv = act(round, { type: 'shoot', index: wrongIdx })
    expect(missEv.life).toBe(-1)
    expect(round.state.wrongIndex).toBe(wrongIdx)

    // Shooting a non-lowest active meteor destroys only that meteor while others stay active.
    const snapshotCannons = round.state.cannons.map((c) => c.zh)
    const highest = [...round.state.meteors].sort((a, b) => a.y - b.y)[0]
    const targetCannon = round.state.cannons.findIndex((c) => c.zh === round.faces[highest.word].zh)
    const countBefore = round.state.meteors.length
    const hitEv = act(round, { type: 'shoot', index: targetCannon })
    expect(hitEv.life).toBe(0)
    expect(hitEv.score).toBeGreaterThan(0)
    expect(round.state.meteors.length).toBe(countBefore - 1)
    expect(round.state.meteors.some((m) => m.id === highest.id)).toBe(false)
    expect(round.state.resolved).toBe(1)
    // Cannons already on the board stay in place instead of jumping.
    expect(round.state.cannons.map((c) => c.zh)).toEqual(snapshotCannons)

    // Let active meteors land until one impacts, costing a life and advancing resolved.
    const resolvedBefore = round.state.resolved
    let landedEv = null
    for (let t = 0; t < 30; t += 1) {
      const ev = act(round, { type: 'tick' })
      if (ev.life < 0) {
        landedEv = ev
        break
      }
    }
    expect(landedEv).toBeTruthy()
    expect(landedEv.life).toBeLessThan(0)
    expect(landedEv.mistakes.length).toBeGreaterThan(0)
    expect(round.state.resolved).toBeGreaterThan(resolvedBefore)
    expect(round.done).toBe(false)
  })

  it('whack shows one mole at a time on a 1s-up / 2s-down cycle', () => {
    const round = createRound('whack', refs(6), lib(), refs(6), zeroRandom, 0)
    const visible = () => round.state.holes.filter((h) => h.visible)
    expect(visible().length).toBe(1)
    const firstIndex = round.state.visibleIndex
    const firstWord = round.state.lastWord

    act(round, { type: 'tick' }) // 1s up -> hide
    expect(visible().length).toBe(0)
    expect(round.state.cycle).toBe('down')

    act(round, { type: 'tick' }) // down second 1
    expect(visible().length).toBe(0)

    act(round, { type: 'tick' }) // down second 2 -> next mole
    expect(visible().length).toBe(1)
    expect(round.state.visibleIndex).not.toBe(firstIndex)
    expect(round.state.lastWord).not.toBe(firstWord)
  })

  it('crossword runs 1–3 boards per round depending on batch size', () => {
    const small = createRound('crossword', refs(6), crossLib(), refs(6), () => 0.9, 0)
    expect(small.state.boardTotal).toBe(1)

    const medRefs = Array.from({ length: 10 }, (_v, i) => ({ lesson: 1, index: i % 6 }))
    const med = createRound('crossword', medRefs, crossLib(), medRefs, () => 0.9, 0)
    expect(med.state.boardTotal).toBe(2)
    for (let b = 0; b < 2; b += 1) {
      const layout = med.state.layout
      for (let row = 0; row < layout.cells.length; row += 1) {
        for (let col = 0; col < layout.cells[row].length; col += 1) {
          const cell = layout.cells[row][col]
          if (!cell.char) continue
          act(med, { type: 'tap', value: { row, col } })
          act(med, { type: 'input', value: cell.char })
        }
      }
      act(med, { type: 'check' })
    }
    expect(med.done).toBe(true)
    expect(med.cleared).toBe(true)
  })

  it('whack counts both hits and misses toward total steps', () => {
    const round = createRound('whack', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(round.state.total).toBe(6)
    expect(round.state.step).toBe(0)
    for (let s = 0; s < 6; s += 1) {
      const idx = round.state.visibleIndex
      act(round, { type: 'tap', index: idx })
    }
    expect(round.state.step).toBe(6)
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
  })

  it('whack holes are not all the same word and a wrong tap loses time', () => {
    const round = createRound('whack', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(new Set(round.state.holes.map((h) => h.word)).size).toBeGreaterThan(1)

    // Advance to a wrong mole (the first mole is the correct target).
    act(round, { type: 'tick' })
    act(round, { type: 'tick' })
    act(round, { type: 'tick' })
    const wrongIndex = round.state.visibleIndex
    expect(round.state.holes[wrongIndex].word).not.toBe(round.state.targetWord)
    const before = round.state.remaining
    const event = act(round, { type: 'tap', index: wrongIndex })
    expect(event.life).toBe(0)
    expect(round.state.remaining).toBeLessThan(before)
  })

  it('whack resets remaining time on a correct hit in both infinite and timed rounds', () => {
    const inf = createRound('whack', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(inf.state.initialSeconds).toBe(60)
    act(inf, { type: 'tick' })
    act(inf, { type: 'tick' })
    act(inf, { type: 'tick' })
    const wrongIdx = inf.state.visibleIndex
    act(inf, { type: 'tap', index: wrongIdx })
    expect(inf.state.remaining).toBeLessThan(60)
    const hitInf = inf.state.holes.findIndex((h) => h.visible && h.word === inf.state.targetWord)
    const evInf = act(inf, { type: 'tap', index: hitInf })
    expect(evInf.clock).toBe('reset')
    expect(inf.state.remaining).toBe(60)

    const timed = createRound('whack', refs(6), lib(), refs(6), zeroRandom, 10)
    expect(timed.state.initialSeconds).toBe(10)
    act(timed, { type: 'tick' })
    act(timed, { type: 'tick' })
    act(timed, { type: 'tick' })
    act(timed, { type: 'tap', index: timed.state.visibleIndex })
    expect(timed.state.remaining).toBeLessThan(10)
    const hitTimed = timed.state.holes.findIndex((h) => h.visible && h.word === timed.state.targetWord)
    const evTimed = act(timed, { type: 'tap', index: hitTimed })
    expect(evTimed.clock).toBe('reset')
    expect(timed.state.remaining).toBe(10)
  })

  it('nokanji prompt has no kanji and chooses a Chinese meaning', () => {
    const round = createRound('nokanji', refs(6), lib(), refs(6), zeroRandom, 0)
    expect(round.state.question.promptFace).toBe('kana')
    expect(/[^\u3040-\u309f]/.test(round.state.question.prompt)).toBe(false)
    const event = act(round, { type: 'choose', index: round.state.question.correctIndex })
    expect(event.life).toBe(0)
    expect(event.score).toBeGreaterThan(0)
  })

  // Regression: `buildQuestion` used to return undefined, so every question
  // after the first was stored as `undefined` and the board rendered blank.
  it('nokanji disables wrong options for retry and advances on correct answer or timeout reveal', () => {
    const round = createRound('nokanji', refs(6), lib(), refs(6), zeroRandom, 0)
    const seen = new Set()
    for (let step = 0; step < 5; step += 1) {
      const question = round.state.question
      expect(question, `question ${step}`).toBeTruthy()
      expect(question.promptFace).toBe('kana')
      expect(question.answerFace).toBe('zh')
      expect(/[^\u3040-\u309f]/.test(question.prompt)).toBe(false)
      expect(question.choices.length).toBeGreaterThanOrEqual(2)
      expect(question.choices.filter((choice) => choice.correct).length).toBe(1)
      expect(question.choices[question.correctIndex].correct).toBe(true)
      expect(new Set(question.choices.map((choice) => choice.text)).size).toBe(question.choices.length)
      seen.add(question.prompt)
      if (step % 2 === 0) {
        const wrong = question.choices.findIndex((choice) => !choice.correct)
        const wrongEv = act(round, { type: 'choose', index: wrong })
        expect(wrongEv.life).toBe(-1)
        expect(round.state.phase).toBe('ask')
        expect(round.state.wrongIndices).toEqual([wrong])
        act(round, { type: 'choose', index: question.correctIndex })
        expect(round.state.phase).toBe('correct')
        act(round, { type: 'next' })
      } else {
        act(round, { type: 'timeout' })
        expect(round.state.phase).toBe('reveal')
        expect(round.reveal.text).toBe(question.choices[question.correctIndex].text)
        act(round, { type: 'confirm' })
      }
      expect(round.state.phase).toBe('ask')
      expect(round.state.wrongIndices).toEqual([])
    }
    expect(seen.size).toBe(5)
  })

  it('nokanji finishes the round after the last question', () => {
    const round = createRound('nokanji', refs(3), lib(3), refs(3), zeroRandom, 0)
    for (let i = 0; i < 3; i += 1) {
      act(round, { type: 'choose', index: round.state.question.correctIndex })
      act(round, { type: 'next' })
    }
    expect(round.done).toBe(true)
    expect(round.cleared).toBe(true)
    expect(round.state.phase).toBe('done')
  })

  it('crossword omits cell.correct on input, uses submitStatus 成功/失敗, and ignores timeout', () => {
    const round = createRound('crossword', refs(6), crossLib(), refs(6), () => 0.9, 30)
    expect(round.clock.active).toBe(false)
    const layout = round.state.layout
    let firstCell = null
    for (let r = 0; r < layout.cells.length && !firstCell; r += 1) {
      for (let c = 0; c < layout.cells[r].length; c += 1) {
        if (layout.cells[r][c].char) {
          firstCell = { row: r, col: c, char: layout.cells[r][c].char }
          break
        }
      }
    }
    act(round, { type: 'tap', value: { row: firstCell.row, col: firstCell.col } })
    act(round, { type: 'input', value: firstCell.char })
    expect(layout.cells[firstCell.row][firstCell.col].correct).toBeUndefined()

    const failEv = act(round, { type: 'check' })
    expect(failEv.life).toBe(0)
    expect(failEv.message).toBe('失敗')
    expect(round.state.submitStatus).toBe('fail')

    const timeoutEv = act(round, { type: 'timeout' })
    expect(timeoutEv.life).toBe(0)
    expect(round.done).toBe(false)
    expect(round.state.phase).toBe('play')

    for (let r = 0; r < layout.cells.length; r += 1) {
      for (let c = 0; c < layout.cells[r].length; c += 1) {
        const cell = layout.cells[r][c]
        if (!cell.char) continue
        act(round, { type: 'tap', value: { row: r, col: c } })
        act(round, { type: 'input', value: cell.char })
      }
    }
    const winEv = act(round, { type: 'check' })
    expect(winEv.message).toBe('成功')
    expect(round.state.submitStatus).toBe('success')
    expect(round.done).toBe(true)
  })

  it('snake resets countdown on every eaten correct kana (吃一字)', () => {
    const round = createRound('snake', refs(6), lib(), refs(6), seeded(0.42), 10)
    const state = round.state
    const firstTarget = state.targets[0]
    const row = Math.floor(firstTarget / COLS)
    const col = firstTarget % COLS
    const prevCol = (col - 1 + COLS) % COLS
    state.snake = [row * COLS + prevCol, row * COLS + ((prevCol - 1 + COLS) % COLS), row * COLS + ((prevCol - 2 + COLS) % COLS)]
    state.dir = 'right'
    state.pendingDir = null
    const ev = act(round, { type: 'tick' })
    expect(ev.message).toBe('吃一字')
    expect(ev.clock).toBe('reset')
  })

  it('answerKana strips special symbols across character-input modes (e.g. …メートル -> めーとる)', () => {
    const symWords = [
      { japanese: '…メートル', kanji: null, chinese: '…公尺' },
      { japanese: '～さん', kanji: null, chinese: '～先生' },
      { japanese: 'おなまえは？', kanji: 'お名前は？', chinese: '您貴姓？' },
      { japanese: 'はじめまして。', kanji: '初めまして。', chinese: '初次見面。' },
      { japanese: '～からきました。', kanji: null, chinese: '我從～來。' },
      { japanese: '…えん', kanji: '…円', chinese: '…日圓' },
    ]
    const symLib = {
      getVols: () => symWords,
      entry: ({ index }) => symWords[index] ?? null,
    }
    const symRefs = symWords.map((_v, index) => ({ lesson: 1, index }))
    for (const mode of ['wordle', 'hangman', 'sushi', 'fillblank', 'snake', 'crossword', 'wordsearch']) {
      const round = createRound(mode, symRefs, symLib, symRefs, () => 0.3, 0)
      if (round.state.target) {
        const text = Array.isArray(round.state.target) ? round.state.target.join('') : round.state.target
        expect(text, mode).not.toMatch(/[…～？。]/)
      }
      if (round.state.queue) {
        for (const item of round.state.queue) {
          expect(item.inputKana, mode).not.toMatch(/[…～？。]/)
        }
      }
      if (round.state.chars) {
        expect(round.state.chars.join(''), mode).not.toMatch(/[…～？。]/)
      }
    }
  })
})
