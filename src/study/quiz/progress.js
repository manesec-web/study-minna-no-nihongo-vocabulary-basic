// Pure round-progress, remaining-rounds, and mistake-recording helpers.
// Kept free of DOM / Vue dependencies so both the view and tests share the same math.
import { sameRef } from './faces.js'

function crosswordBoardRatio(layout) {
  const rows = layout?.cells
  if (!Array.isArray(rows) || rows.length === 0) return 0
  let total = 0
  let correct = 0
  for (const row of rows) {
    for (const cell of row) {
      if (!cell?.char) continue
      total += 1
      if (cell.filled === cell.char) correct += 1
    }
  }
  return total > 0 ? correct / total : 0
}

export function roundProgress(round) {
  if (!round || !round.state) return 0
  if (round.done && round.cleared) return 100
  const state = round.state
  let ratio = 0

  switch (round.mode) {
    case 'choice':
    case 'spell':
    case 'fillblank':
    case 'nokanji':
    case 'miner':
    case 'claw':
      ratio = (state.index ?? 0) / Math.max(1, round.faces?.length ?? 1)
      break
    case 'pairs': {
      const cards = state.cards ?? []
      ratio = cards.filter((c) => c.matched).length / Math.max(1, cards.length)
      break
    }
    case 'match3':
      ratio = (state.clearCount ?? 0) / Math.max(1, state.targetClears ?? 10)
      break
    case 'connect': {
      const cells = state.cells ?? []
      ratio = cells.filter((c) => c.cleared).length / Math.max(1, cells.length)
      break
    }
    case 'boss': {
      const maxHp = Math.max(1, state.maxHp ?? 1)
      ratio = (maxHp - (state.hp ?? 0)) / maxHp
      break
    }
    case 'memory':
      ratio = (state.groupIndex ?? 0) / Math.max(1, state.groups?.length ?? 1)
      break
    case 'reaction':
      ratio = (state.hit ?? 0) / Math.max(1, state.total ?? 1)
      break
    case 'columns': {
      const left = state.left ?? []
      ratio = left.filter((c) => c.matched).length / Math.max(1, left.length)
      break
    }
    case 'swipe':
      ratio = (state.position ?? 0) / Math.max(1, state.order?.length ?? 1)
      break
    case 'oddone':
      ratio = (state.played ?? 0) / Math.max(1, state.total ?? 1)
      break
    case 'wordle':
    case 'kanatrap':
    case 'spottypo':
    case 'hangman':
      ratio = (state.index ?? 0) / Math.max(1, state.total ?? 1)
      break
    case 'crossword':
      ratio = ((state.boardIndex ?? 0) + crosswordBoardRatio(state.layout)) / Math.max(1, state.boardTotal ?? 1)
      break
    case 'falling':
    case 'shooter':
    case 'runner': {
      const total = Math.max(1, state.total ?? 1)
      const completed = round.done ? total : Math.max(0, state.resolved ?? 0)
      ratio = completed / total
      break
    }
    case 'whack':
      ratio = (state.step ?? 0) / Math.max(1, state.total ?? 1)
      break
    case 'mahjong': {
      const tiles = state.tiles ?? []
      ratio = tiles.filter((t) => t.cleared).length / Math.max(1, tiles.length)
      break
    }
    case 'sushi':
    case 'snake':
    case 'catcher':
      ratio = (state.position ?? 0) / Math.max(1, state.queue?.length ?? 1)
      break
    case 'wordsearch': {
      const wordCount = Math.max(1, state.layout?.words?.length ?? 5)
      const boardPart = (state.found?.length ?? 0) / wordCount
      ratio = ((state.boardIndex ?? 0) + boardPart) / Math.max(1, state.boardTotal ?? 1)
      break
    }
    default:
      ratio = 0
  }

  return Math.min(round.done ? 100 : 99, Math.max(0, Math.floor(ratio * 100)))
}

export function roundsRemaining(run) {
  if (!run?.batches) return 0
  return Math.max(0, run.batches.length - Math.max(0, run.roundIndex ?? 0))
}

export const ACCURACY_EMOJIS = {
  0: ['💀', '☠️', '😭', '🥲', '🫠'],
  10: ['😭', '😢', '😿', '🥺', '🫥'],
  20: ['😔', '😞', '😩', '😫', '😮‍💨'],
  30: ['😕', '😟', '🙁', '😬', '😓'],
  40: ['😐', '😶', '😑', '🫤', '🤔'],
  50: ['🙂', '😊', '😌', '🌱', '✨'],
  60: ['😁', '😄', '😃', '🌟', '⭐'],
  70: ['🤩', '😎', '🔥', '💪', '🚀'],
  80: ['😍', '🥰', '💖', '💯', '🎯'],
  90: ['🥳', '🎊', '🎉', '🏅', '🏆'],
  100: [
    '🎉', '🥳', '🎊', '🎆', '🎇', '🏆', '🥇', '👑', '💐', '🎁',
    '✨', '🌈', '🪅', '🎈', '🤩', '🙌', '👏', '💖', '❤️‍🔥', '💯',
  ],
}

export function accuracyPercent(correct, wrong) {
  const c = Math.max(0, Number(correct) || 0)
  const w = Math.max(0, Number(wrong) || 0)
  if (c + w === 0) return 0
  return Math.min(100, Math.max(0, Math.round((c / (c + w)) * 100)))
}

export function accuracyTier(percent) {
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0))
  return Math.floor(clamped / 10) * 10
}

export function pickAccuracyEmoji(percent, rng = Math.random) {
  const list = ACCURACY_EMOJIS[accuracyTier(percent)] ?? ACCURACY_EMOJIS[0]
  const value = Math.min(0.999999, Math.max(0, Number(rng()) || 0))
  return list[Math.floor(value * list.length)]
}

export function recordAttempt(round, run, event) {
  if (!round || !run || !event) return
  if ((event.score || 0) > 0) {
    round.correctCount = (round.correctCount ?? 0) + 1
    run.correctCount = (run.correctCount ?? 0) + 1
  } else if ((event.life || 0) < 0 || (event.mistakes && event.mistakes.length > 0) || event.message === '時間到') {
    const delta = (event.life || 0) < 0 ? Math.abs(event.life) : 1
    round.wrongCount = (round.wrongCount ?? 0) + delta
    run.wrongCount = (run.wrongCount ?? 0) + delta
  }
}

export function recordMistakes(run, faces) {
  if (!run || !Array.isArray(faces)) return
  if (!Array.isArray(run.mistakes)) run.mistakes = []
  for (const face of faces) {
    if (!face || !face.ref) continue
    const existing = run.mistakes.find((entry) => sameRef(entry.ref, face.ref))
    if (existing) {
      existing.count += 1
    } else {
      run.mistakes.push({
        ref: face.ref,
        jp: face.jp ?? face.kana ?? '',
        kana: face.kana ?? '',
        zh: face.zh ?? '',
        count: 1,
      })
    }
  }
}
