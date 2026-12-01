// 單字貪食蛇 (snake): a fine grid of many small cells (COLS × ROWS), mostly
// empty, where each cell holds at most one hiragana. The current word's kana
// are laid along a reserved self-avoiding walk from the start, so a winning
// route always exists; wrong kana are scattered off that walk and can never
// block it. The snake eats the current word's kana in order.
//
//   - a CORRECT kana stays gone (「吃掉了就不需要出現」) and the snake grows;
//   - a WRONG kana is eaten, the snake shrinks by one, and the kana reappears
//     after ~1s in a random empty cell: the engine only queues it on
//     `state.respawn` and flags the event, the view dispatches the late
//     `respawn` action (src/study/quiz/respawn-timer.js), never the .vue;
//   - the wall wraps around: leaving through the right edge re-enters from the
//     left, and the same on the other three edges; only the snake's own body
//     costs a life and resets the snake (the board keeps its progress);
//   - direction input is queued so a fast reversal cannot self-collide.
import { fillQueue, rng01 } from './shared.js'

export const usesPool = false
export const usesRng = true

export const COLS = 13
export const ROWS = 17
export const START_LENGTH = 3
// How many wrong kana are scattered initially (half the old default) and
// added incrementally on each completed word.
export const DISTRACTOR_MIN = 11
export const DISTRACTOR_MAX = 14
const STEP_DISTRACTOR_MIN = 3
const STEP_DISTRACTOR_MAX = 5
const MIN_OPEN_CELLS = 16

const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'

const DIRVEC = { up: { dr: -1, dc: 0 }, down: { dr: 1, dc: 0 }, left: { dr: 0, dc: -1 }, right: { dr: 0, dc: 1 } }
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' }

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

function cellIndex(row, col) {
  return row * COLS + col
}

function startCells() {
  // The head sits at column START_LENGTH on the third row, body to its left,
  // facing right. The rows above stay clear so the first turn is always safe.
  const row = 2
  const head = cellIndex(row, START_LENGTH)
  return Array.from({ length: START_LENGTH }, (_v, i) => head - i)
}

function aheadCells(state, steps = 2) {
  const avoid = new Set()
  if (!state.snake.length) return avoid
  const vec = DIRVEC[state.pendingDir ?? state.dir]
  let r = Math.floor(state.snake[0] / COLS)
  let c = state.snake[0] % COLS
  for (let i = 0; i < steps; i += 1) {
    r = (r + vec.dr + ROWS) % ROWS
    c = (c + vec.dc + COLS) % COLS
    avoid.add(cellIndex(r, c))
  }
  return avoid
}

function countEmptyCells(state) {
  const snakeSet = new Set(state.snake)
  let count = 0
  for (let i = 0; i < state.grid.length; i += 1) {
    if (state.grid[i] == null && !snakeSet.has(i)) count += 1
  }
  return count
}

function pickCellForPlacement(
  state,
  rng,
  { preferAvoid = new Set(), allowReplaceDistractor = false, forceReplaceDistractor = false, exclude = new Set() } = {},
) {
  const snakeSet = new Set(state.snake)
  if (!forceReplaceDistractor) {
    const emptyPreferred = []
    const emptyAny = []
    for (let i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i] != null || snakeSet.has(i) || exclude.has(i)) continue
      emptyAny.push(i)
      if (!preferAvoid.has(i)) emptyPreferred.push(i)
    }
    const emptyPool = emptyPreferred.length > 0 ? emptyPreferred : emptyAny
    if (emptyPool.length > 0) {
      return emptyPool[Math.floor(rng01(rng) * emptyPool.length)]
    }
  }

  if (allowReplaceDistractor || forceReplaceDistractor) {
    const distPreferred = []
    const distAny = []
    for (let i = 0; i < state.grid.length; i += 1) {
      const cell = state.grid[i]
      if (!cell || cell.target || snakeSet.has(i) || exclude.has(i)) continue
      distAny.push(i)
      if (!preferAvoid.has(i)) distPreferred.push(i)
    }
    const distPool = distPreferred.length > 0 ? distPreferred : distAny
    if (distPool.length > 0) {
      return distPool[Math.floor(rng01(rng) * distPool.length)]
    }
  }

  return null
}

function resetSnake(state, rng) {
  state.snake = startCells()
  state.dir = 'right'
  state.pendingDir = null
  for (const at of state.snake) {
    const displaced = state.grid[at]
    if (!displaced) continue
    state.grid[at] = null
    if (displaced.target && rng) {
      const dest = pickCellForPlacement(state, rng, { allowReplaceDistractor: true })
      if (dest != null) {
        state.grid[dest] = displaced
        state.targets = state.targets.map((idx) => (idx === at ? dest : idx))
      } else {
        state.targets = state.targets.filter((idx) => idx !== at)
      }
      markFood(state)
    } else if (!displaced.target && rng && countEmptyCells(state) > 0) {
      const dest = pickCellForPlacement(state, rng, { allowReplaceDistractor: false })
      if (dest != null) state.grid[dest] = displaced
    }
  }
}

// A kana of the current word. `target` tells the rule from the distractors;
// the walk order of the target cells is kept in `state.targets`.
function currentChars(state) {
  return Array.from(wordKana(state.queue[state.position]))
}

function markFood(state) {
  const expected = currentChars(state)[state.targetIndex]
  state.foodAt = null
  if (expected == null) return
  const at = state.targets.find((index) => state.grid[index]?.char === expected)
  state.foodAt = at ?? null
}

// Drop target cells the word no longer needs (a duplicated kana satisfied by
// another cell), keeping the rest in walk order.
function pruneTargets(state) {
  const needed = currentChars(state).slice(state.targetIndex)
  const kept = []
  for (const ch of needed) {
    const at = state.targets.find((index) => !kept.includes(index) && state.grid[index]?.char === ch)
    if (at != null) kept.push(at)
  }
  for (const index of state.targets) {
    if (!kept.includes(index)) state.grid[index] = null
  }
  state.targets = kept
}

function buildInitialLevel(state, rng) {
  const chars = currentChars(state)
  state.grid = new Array(COLS * ROWS).fill(null)
  state.targets = []
  state.targetIndex = 0
  state.respawn = []
  resetSnake(state, rng)

  // The reserved walk: head → each kana in turn, two or three cells apart,
  // turning down one row at a wall and drifting down a row now and then. It
  // only ever moves down or sideways, so it never revisits a cell.
  const reserved = new Set(state.snake)
  const route = []
  let row = 2
  let col = START_LENGTH
  let dx = 1
  const step = () => {
    if (col + dx < 0 || col + dx >= COLS) {
      // A wall turn steps down one row and reverses. With at most six kana the
      // walk never reaches the bottom row; the clamp is only a safety net.
      row = Math.min(row + 1, ROWS - 1)
      dx = -dx
    } else {
      col += dx
    }
    reserved.add(cellIndex(row, col))
    route.push(cellIndex(row, col))
  }
  chars.forEach((ch, k) => {
    const steps = 2 + Math.floor(rng01(rng) * 2)
    for (let s = 0; s < steps; s += 1) step()
    state.grid[cellIndex(row, col)] = { char: ch, target: true }
    state.targets.push(cellIndex(row, col))
    if (k < chars.length - 1 && rng01(rng) < 0.6 && row < ROWS - 2) {
      row += 1
      reserved.add(cellIndex(row, col))
      route.push(cellIndex(row, col))
    }
  })
  state.route = route

  // Wrong kana: never a kana of the current word, never on the walk.
  const wordChars = new Set(chars)
  const pool = Array.from(KANA).filter((ch) => !wordChars.has(ch))
  const count = DISTRACTOR_MIN + Math.floor(rng01(rng) * (DISTRACTOR_MAX - DISTRACTOR_MIN + 1))
  let placed = 0
  for (let tries = 0; tries < 600 && placed < count; tries += 1) {
    const at = Math.floor(rng01(rng) * state.grid.length)
    if (state.grid[at] || reserved.has(at)) continue
    state.grid[at] = { char: pool[Math.floor(rng01(rng) * pool.length)], target: false }
    placed += 1
  }
  markFood(state)
}

function appendNextWord(state, rng) {
  state.targets = []
  state.targetIndex = 0
  state.route = []

  const chars = currentChars(state)
  const wordChars = new Set(chars)
  const pool = Array.from(KANA).filter((ch) => !wordChars.has(ch))
  const avoid = aheadCells(state, 2)
  const snakeSet = new Set(state.snake)

  // Promote existing distractors matching the new word's kana where possible,
  // and swap any remaining matching distractors so wrong kana stay wrong.
  const targets = new Array(chars.length).fill(null)
  const claimed = new Set()
  for (let k = 0; k < chars.length; k += 1) {
    let fallbackIdx = null
    let preferredIdx = null
    for (let i = 0; i < state.grid.length; i += 1) {
      const cell = state.grid[i]
      if (!cell || cell.target || cell.char !== chars[k] || claimed.has(i) || snakeSet.has(i)) continue
      if (fallbackIdx == null) fallbackIdx = i
      if (!avoid.has(i)) {
        preferredIdx = i
        break
      }
    }
    const chosen = preferredIdx ?? fallbackIdx
    if (chosen != null) {
      state.grid[chosen] = { char: chars[k], target: true }
      targets[k] = chosen
      claimed.add(chosen)
    }
  }

  for (let i = 0; i < state.grid.length; i += 1) {
    const cell = state.grid[i]
    if (cell && !cell.target && wordChars.has(cell.char)) {
      state.grid[i] = { char: pool[Math.floor(rng01(rng) * pool.length)], target: false }
    }
  }

  state.respawn = state.respawn.map((ch) =>
    wordChars.has(ch) ? pool[Math.floor(rng01(rng) * pool.length)] : ch,
  )

  for (let k = 0; k < chars.length; k += 1) {
    if (targets[k] != null) continue
    const at = pickCellForPlacement(state, rng, {
      preferAvoid: avoid,
      allowReplaceDistractor: true,
      forceReplaceDistractor: false,
    })
    if (at != null) {
      state.grid[at] = { char: chars[k], target: true }
      targets[k] = at
    }
  }
  state.targets = targets.filter((at) => at != null)

  // Incrementally add a few distractors; replace existing distractors when crowded/full.
  const stepCount = STEP_DISTRACTOR_MIN + Math.floor(rng01(rng) * (STEP_DISTRACTOR_MAX - STEP_DISTRACTOR_MIN + 1))
  const added = new Set()
  for (let i = 0; i < stepCount; i += 1) {
    const crowded = countEmptyCells(state) <= MIN_OPEN_CELLS
    const at = pickCellForPlacement(state, rng, {
      preferAvoid: avoid,
      allowReplaceDistractor: true,
      forceReplaceDistractor: crowded,
      exclude: added,
    })
    if (at == null) break
    state.grid[at] = { char: pool[Math.floor(rng01(rng) * pool.length)], target: false }
    added.add(at)
  }

  markFood(state)
}

export function create(round, faces, _poolFaces, rng) {
  round.state = {
    queue: fillQueue(eligibleWords(faces), faces.length, rng),
    position: 0,
    grid: [],
    targets: [],
    route: [],
    snake: [],
    dir: 'right',
    pendingDir: null,
    targetIndex: 0,
    foodAt: null,
    respawn: [],
    phase: 'play',
  }
  buildInitialLevel(round.state, rng)
}

function noop() {
  return { life: 0, score: 0, clock: null, message: null }
}

export function act(round, action) {
  const state = round.state
  if (state.phase !== 'play') return noop()

  if (action.type === 'dir' && typeof action.value === 'string' && DIRVEC[action.value]) {
    const effective = state.pendingDir ?? state.dir
    if (OPPOSITE[action.value] !== effective) state.pendingDir = action.value
    return noop()
  }

  if (action.type === 'respawn') {
    // One queued wrong kana returns in an empty cell (never under the snake),
    // replacing an existing distractor if the board has no empty cell left.
    let ch = state.respawn.shift()
    if (ch == null) return noop()
    const wordChars = new Set(currentChars(state))
    if (wordChars.has(ch)) {
      const pool = Array.from(KANA).filter((k) => !wordChars.has(k))
      ch = pool[Math.floor(rng01(round.rng) * pool.length)]
    }
    const at = pickCellForPlacement(state, round.rng, {
      allowReplaceDistractor: true,
      forceReplaceDistractor: false,
    })
    if (at == null) {
      state.respawn.unshift(ch)
      return noop()
    }
    state.grid[at] = { char: ch, target: false }
    return noop()
  }

  if (action.type === 'tick') {
    if (state.pendingDir) {
      state.dir = state.pendingDir
      state.pendingDir = null
    }
    const head = state.snake[0]
    const vec = DIRVEC[state.dir]
    const row = Math.floor(head / COLS)
    const col = head % COLS
    // Wrap through the walls: the snake leaves one edge and re-enters from the
    // opposite edge, so only colliding with its own body counts as a crash.
    const nr = (row + vec.dr + ROWS) % ROWS
    const nc = (col + vec.dc + COLS) % COLS
    const next = cellIndex(nr, nc)
    if (state.snake.includes(next)) {
      round.streak = 0
      resetSnake(state, round.rng)
      const current = state.queue[state.position]
      return { life: -1, score: 0, clock: null, message: '撞到自己', mistakes: current ? [current] : [] }
    }

    const cell = state.grid[next]
    const chars = currentChars(state)
    const expected = chars[state.targetIndex]

    if (cell && cell.target && cell.char === expected) {
      // Correct: gone for good, the snake grows.
      state.grid[next] = null
      state.snake.unshift(next)
      state.targets = state.targets.filter((index) => index !== next)
      state.targetIndex += 1
      if (state.targetIndex >= chars.length) {
        state.position += 1
        if (state.position >= state.queue.length) {
          round.done = true
          round.cleared = true
          state.phase = 'done'
          return { life: 0, score: 25 + round.streak * 5, clock: 'stop', message: '吃完' }
        }
        round.streak += 1
        appendNextWord(state, round.rng)
        return { life: 0, score: 10 + round.streak * 5, clock: 'reset', message: '吃完整詞' }
      }
      pruneTargets(state)
      markFood(state)
      round.streak += 1
      return { life: 0, score: 5, clock: 'reset', message: '吃一字' }
    }

    if (cell) {
      // Wrong kana: eaten, the snake shrinks, and the kana comes back later.
      state.grid[next] = null
      state.snake.unshift(next)
      state.snake.pop()
      if (state.snake.length > 1) state.snake.pop()
      state.respawn.push(cell.char)
      round.streak = 0
      const current = state.queue[state.position]
      return { life: 0, score: 0, clock: null, message: '吃到干擾字', respawn: true, mistakes: current ? [current] : [] }
    }

    // Empty cell: plain move.
    state.snake.unshift(next)
    state.snake.pop()
    return noop()
  }

  if (action.type === 'timeout') {
    round.done = true
    round.cleared = false
    state.phase = 'done'
    const current = state.queue[state.position]
    return { life: -1, score: 0, clock: 'stop', message: '時間到', mistakes: current ? [current] : [] }
  }
  return noop()
}
