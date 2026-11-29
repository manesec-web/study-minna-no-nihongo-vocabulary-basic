// Shared validator for 400x300 Rough.js whiteboard drawing steps.
// Used by the generation workflow, scripts/write-sha256.mjs, and unit tests.

export const ALLOWED_TYPES = ['line', 'rect', 'circle', 'arrow', 'curve', 'text']

export const ALLOWED_COLORS = [
  '#1e293b',
  '#94a3b8',
  '#dc2626',
  '#2563eb',
  '#16a34a',
  '#d97706',
]

export const ALLOWED_FILLS = ['#fef3c7', '#dbeafe', '#fee2e2', '#dcfce7']

export const SAFE_X_MIN = 35
export const SAFE_X_MAX = 365
export const SAFE_Y_MIN = 35
export const SAFE_Y_MAX = 265

export const MIN_STEPS = 6
export const MAX_STEPS = 12
export const MAX_TEXT_CHARS = 10
export const MIN_TEXT_SIZE = 14
export const MAX_TEXT_SIZE = 20
export const CANVAS_WIDTH = 400
export const CANVAS_HEIGHT = 300
export const MAX_MEANING_CHARS = 20
export const MAX_MNEMONIC_CHARS = 30
export const MAX_EXAMPLE_JP_CHARS = 15

const PURE_KANA_RE = /^[\u3041-\u3096\u30A1-\u30FA\u30FC]+$/
const SMALL_COMBINING_KANA = new Set([
  'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゃ', 'ゅ', 'ょ', 'ゎ',
  'ァ', 'ィ', 'ゥ', 'ェ', 'ォ', 'ャ', 'ュ', 'ョ', 'ヮ',
])

export function isPureKana(reading) {
  return typeof reading === 'string' && PURE_KANA_RE.test(reading)
}

export function countMora(reading) {
  if (!isPureKana(reading)) return 0
  let count = 0
  for (let i = 0; i < reading.length; i += 1) {
    const ch = reading[i]
    if (i > 0 && SMALL_COMBINING_KANA.has(ch)) continue
    count += 1
  }
  return count
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNum(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function inRange(value, min, max) {
  return isFiniteNum(value) && value >= min && value <= max
}

function isWideChar(ch) {
  const code = ch.codePointAt(0) ?? 0
  return (
    code >= 0x2e80 ||
    (code >= 0x1100 && code <= 0x11ff) ||
    (code >= 0x2000 && code <= 0x206f)
  )
}

function estimateTextBox(step) {
  const size = step.size === undefined ? 16 : step.size
  const chars = [...step.text.trim()]
  let widthUnits = 0
  for (const ch of chars) {
    widthUnits += isWideChar(ch) ? 0.95 : 0.55
  }
  const halfW = (widthUnits * size) / 2
  const halfH = size * 0.55
  return {
    left: step.x - halfW,
    right: step.x + halfW,
    top: step.y - halfH,
    bottom: step.y + halfH,
  }
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

export function validateDrawingSteps(steps) {
  const errors = []
  if (!Array.isArray(steps)) {
    return ['drawing steps must be an array']
  }
  if (steps.length < MIN_STEPS || steps.length > MAX_STEPS) {
    errors.push(`drawing must have ${MIN_STEPS}–${MAX_STEPS} steps (got ${steps.length})`)
  }

  const textEntries = []

  steps.forEach((step, idx) => {
    const prefix = `step[${idx}]`
    if (!isPlainObject(step)) {
      errors.push(`${prefix} must be an object`)
      return
    }
    if (!ALLOWED_TYPES.includes(step.type)) {
      errors.push(`${prefix}.type invalid: ${String(step.type)}`)
      return
    }

    if (typeof step.color !== 'string' || !ALLOWED_COLORS.includes(step.color.toLowerCase())) {
      errors.push(`${prefix}.color invalid: ${String(step.color)}`)
    }

    if (step.fill !== undefined && step.fill !== null) {
      if (step.type !== 'rect' && step.type !== 'circle') {
        errors.push(`${prefix}.fill is only allowed on rect or circle`)
      } else if (typeof step.fill !== 'string' || !ALLOWED_FILLS.includes(step.fill.toLowerCase())) {
        errors.push(`${prefix}.fill invalid: ${String(step.fill)}`)
      }
    }

    if (step.strokeWidth !== undefined && step.strokeWidth !== null) {
      if (!isFiniteNum(step.strokeWidth) || step.strokeWidth <= 0 || step.strokeWidth > 10) {
        errors.push(`${prefix}.strokeWidth must be > 0 and <= 10`)
      }
    }

    switch (step.type) {
      case 'line':
      case 'arrow': {
        if (!inRange(step.x1, SAFE_X_MIN, SAFE_X_MAX)) {
          errors.push(`${prefix}.x1 out of safe bounds [${SAFE_X_MIN}, ${SAFE_X_MAX}]`)
        }
        if (!inRange(step.x2, SAFE_X_MIN, SAFE_X_MAX)) {
          errors.push(`${prefix}.x2 out of safe bounds [${SAFE_X_MIN}, ${SAFE_X_MAX}]`)
        }
        if (!inRange(step.y1, SAFE_Y_MIN, SAFE_Y_MAX)) {
          errors.push(`${prefix}.y1 out of safe bounds [${SAFE_Y_MIN}, ${SAFE_Y_MAX}]`)
        }
        if (!inRange(step.y2, SAFE_Y_MIN, SAFE_Y_MAX)) {
          errors.push(`${prefix}.y2 out of safe bounds [${SAFE_Y_MIN}, ${SAFE_Y_MAX}]`)
        }
        if (
          isFiniteNum(step.x1) &&
          isFiniteNum(step.x2) &&
          isFiniteNum(step.y1) &&
          isFiniteNum(step.y2) &&
          step.x1 === step.x2 &&
          step.y1 === step.y2
        ) {
          errors.push(`${prefix} cannot have zero length`)
        }
        break
      }

      case 'rect': {
        if (!inRange(step.x, SAFE_X_MIN, SAFE_X_MAX)) {
          errors.push(`${prefix}.x out of safe bounds [${SAFE_X_MIN}, ${SAFE_X_MAX}]`)
        }
        if (!inRange(step.y, SAFE_Y_MIN, SAFE_Y_MAX)) {
          errors.push(`${prefix}.y out of safe bounds [${SAFE_Y_MIN}, ${SAFE_Y_MAX}]`)
        }
        if (!isFiniteNum(step.w) || step.w <= 0) {
          errors.push(`${prefix}.w must be > 0`)
        } else if (isFiniteNum(step.x) && step.x + step.w > SAFE_X_MAX) {
          errors.push(`${prefix} right edge x + w (${step.x + step.w}) exceeds ${SAFE_X_MAX}`)
        }
        if (!isFiniteNum(step.h) || step.h <= 0) {
          errors.push(`${prefix}.h must be > 0`)
        } else if (isFiniteNum(step.y) && step.y + step.h > SAFE_Y_MAX) {
          errors.push(`${prefix} bottom edge y + h (${step.y + step.h}) exceeds ${SAFE_Y_MAX}`)
        }
        break
      }

      case 'circle': {
        if (!isFiniteNum(step.d) || step.d <= 0) {
          errors.push(`${prefix}.d must be > 0`)
        }
        if (!isFiniteNum(step.cx) || !isFiniteNum(step.cy)) {
          errors.push(`${prefix}.cx and cy must be finite numbers`)
        } else if (isFiniteNum(step.d) && step.d > 0) {
          const r = step.d / 2
          if (step.cx - r < SAFE_X_MIN || step.cx + r > SAFE_X_MAX) {
            errors.push(`${prefix} horizontal bounds [${step.cx - r}, ${step.cx + r}] outside [${SAFE_X_MIN}, ${SAFE_X_MAX}]`)
          }
          if (step.cy - r < SAFE_Y_MIN || step.cy + r > SAFE_Y_MAX) {
            errors.push(`${prefix} vertical bounds [${step.cy - r}, ${step.cy + r}] outside [${SAFE_Y_MIN}, ${SAFE_Y_MAX}]`)
          }
        }
        break
      }

      case 'curve': {
        if (!Array.isArray(step.points) || step.points.length < 3) {
          errors.push(`${prefix}.points must have at least 3 points`)
        } else {
          step.points.forEach((pt, ptIdx) => {
            if (!Array.isArray(pt) || pt.length !== 2) {
              errors.push(`${prefix}.points[${ptIdx}] must be [x, y]`)
              return
            }
            if (!inRange(pt[0], SAFE_X_MIN, SAFE_X_MAX) || !inRange(pt[1], SAFE_Y_MIN, SAFE_Y_MAX)) {
              errors.push(`${prefix}.points[${ptIdx}] (${pt[0]}, ${pt[1]}) out of safe bounds`)
            }
          })
        }
        break
      }

      case 'text': {
        if (!inRange(step.x, SAFE_X_MIN, SAFE_X_MAX)) {
          errors.push(`${prefix}.x out of safe bounds [${SAFE_X_MIN}, ${SAFE_X_MAX}]`)
        }
        if (!inRange(step.y, SAFE_Y_MIN, SAFE_Y_MAX)) {
          errors.push(`${prefix}.y out of safe bounds [${SAFE_Y_MIN}, ${SAFE_Y_MAX}]`)
        }
        if (typeof step.text !== 'string' || step.text.trim() === '') {
          errors.push(`${prefix}.text must be a non-empty string`)
        } else if ([...step.text.trim()].length > MAX_TEXT_CHARS) {
          errors.push(`${prefix}.text exceeds ${MAX_TEXT_CHARS} chars`)
        }
        if (step.size !== undefined && step.size !== null) {
          if (!inRange(step.size, MIN_TEXT_SIZE, MAX_TEXT_SIZE)) {
            errors.push(`${prefix}.size must be between ${MIN_TEXT_SIZE} and ${MAX_TEXT_SIZE}`)
          }
        }
        if (
          inRange(step.x, SAFE_X_MIN, SAFE_X_MAX) &&
          inRange(step.y, SAFE_Y_MIN, SAFE_Y_MAX) &&
          typeof step.text === 'string' &&
          step.text.trim() !== ''
        ) {
          textEntries.push({ idx, step, box: estimateTextBox(step) })
        }
        break
      }
    }
  })

  for (let i = 0; i < textEntries.length; i += 1) {
    for (let j = i + 1; j < textEntries.length; j += 1) {
      if (boxesOverlap(textEntries[i].box, textEntries[j].box)) {
        errors.push(
          `text overlap between step[${textEntries[i].idx}] ("${textEntries[i].step.text}") and step[${textEntries[j].idx}] ("${textEntries[j].step.text}")`,
        )
      }
    }
  }

  return errors
}

export const validateDrawing = validateDrawingSteps

export function assertValidDrawing(drawing) {
  const errors = validateDrawingSteps(drawing)
  if (errors.length > 0) {
    throw new Error(errors.join('; '))
  }
}

export function validateDrawingEntry(drawing) {
  const errors = []
  if (!Array.isArray(drawing) || drawing.length !== 1) {
    return [`drawing must be a 1-element array (got ${Array.isArray(drawing) ? drawing.length : typeof drawing})`]
  }
  const record = drawing[0]
  if (!isPlainObject(record)) {
    return ['drawing[0] must be an object']
  }
  if (typeof record.id !== 'string' || record.id.trim() === '') {
    errors.push('drawing[0].id must be a non-empty string')
  }
  if (typeof record.word !== 'string' || record.word.trim() === '') {
    errors.push('drawing[0].word must be a non-empty string')
  }
  if (!isPureKana(record.reading)) {
    errors.push(`drawing[0].reading must be pure hiragana/katakana/ー (got ${String(record.reading)})`)
  }
  const mora = countMora(record.reading)
  if (!Array.isArray(record.pitch)) {
    errors.push('drawing[0].pitch must be an array')
  } else {
    if (!record.pitch.every((p) => p === 0 || p === 1)) {
      errors.push('drawing[0].pitch items must be 0 or 1')
    }
    if (mora > 0 && record.pitch.length !== mora) {
      errors.push(`drawing[0].pitch length (${record.pitch.length}) must equal reading mora count (${mora})`)
    }
  }
  if (typeof record.meaning !== 'string' || record.meaning.trim() === '') {
    errors.push('drawing[0].meaning must be a non-empty string')
  } else if ([...record.meaning.trim()].length > MAX_MEANING_CHARS) {
    errors.push(`drawing[0].meaning exceeds ${MAX_MEANING_CHARS} chars`)
  }
  if (typeof record.mnemonic !== 'string' || record.mnemonic.trim() === '') {
    errors.push('drawing[0].mnemonic must be a non-empty string')
  } else if ([...record.mnemonic.trim()].length > MAX_MNEMONIC_CHARS) {
    errors.push(`drawing[0].mnemonic exceeds ${MAX_MNEMONIC_CHARS} chars`)
  }
  if (!isPlainObject(record.example)) {
    errors.push('drawing[0].example must be an object')
  } else {
    if (typeof record.example.jp !== 'string' || record.example.jp.trim() === '') {
      errors.push('drawing[0].example.jp must be a non-empty string')
    } else if ([...record.example.jp.trim()].length > MAX_EXAMPLE_JP_CHARS) {
      errors.push(`drawing[0].example.jp exceeds ${MAX_EXAMPLE_JP_CHARS} chars`)
    }
    if (typeof record.example.zh !== 'string' || record.example.zh.trim() === '') {
      errors.push('drawing[0].example.zh must be a non-empty string')
    }
  }
  if (!isPlainObject(record.canvas) || record.canvas.width !== CANVAS_WIDTH || record.canvas.height !== CANVAS_HEIGHT) {
    errors.push(`drawing[0].canvas must be { width: ${CANVAS_WIDTH}, height: ${CANVAS_HEIGHT} }`)
  }
  errors.push(...validateDrawingSteps(record.steps))
  return errors
}

export function assertValidDrawingEntry(drawing) {
  const errors = validateDrawingEntry(drawing)
  if (errors.length > 0) {
    throw new Error(errors.join('; '))
  }
}
