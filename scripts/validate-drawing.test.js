import { describe, expect, it } from 'vitest'
import {
  assertValidDrawing,
  assertValidDrawingEntry,
  countMora,
  validateDrawing,
  validateDrawingEntry,
} from './validate-drawing.mjs'

function validDemoSteps() {
  return [
    { type: 'line', x1: 40, y1: 235, x2: 360, y2: 235, color: '#94a3b8' },
    { type: 'circle', cx: 110, cy: 175, d: 26, color: '#1e293b' },
    { type: 'line', x1: 110, y1: 188, x2: 110, y2: 235, color: '#1e293b' },
    { type: 'text', x: 110, y: 260, text: '見 (看)', color: '#2563eb', size: 17 },
    { type: 'circle', cx: 295, cy: 75, d: 38, color: '#d97706', fill: '#fef3c7' },
    { type: 'text', x: 295, y: 42, text: '空・星', color: '#d97706', size: 15 },
    { type: 'arrow', x1: 132, y1: 166, x2: 265, y2: 92, color: '#dc2626', strokeWidth: 2.8 },
    { type: 'text', x: 225, y: 152, text: '上げる (向上)', color: '#dc2626', size: 17 },
  ]
}

describe('validateDrawing', () => {
  it('accepts a valid 6–12 step drawing using all primitives', () => {
    const steps = [
      { type: 'rect', x: 50, y: 100, w: 100, h: 60, color: '#2563eb', fill: '#dbeafe' },
      { type: 'circle', cx: 250, cy: 120, d: 40, color: '#1e293b', fill: '#fef3c7' },
      { type: 'line', x1: 40, y1: 220, x2: 360, y2: 220, color: '#94a3b8', strokeWidth: 2 },
      { type: 'arrow', x1: 150, y1: 130, x2: 225, y2: 120, color: '#dc2626', strokeWidth: 2.5 },
      { type: 'curve', points: [[80, 200], [180, 160], [280, 200]], color: '#16a34a', strokeWidth: 2.5 },
      { type: 'text', x: 200, y: 250, text: '記憶標籤', color: '#2563eb', size: 16 },
    ]
    expect(validateDrawing(steps)).toEqual([])
    expect(() => assertValidDrawing(steps)).not.toThrow()
    expect(validateDrawing(validDemoSteps())).toEqual([])
  })

  it('rejects fewer than 6 or more than 12 steps', () => {
    const short = validDemoSteps().slice(0, 5)
    expect(validateDrawing(short).some((msg) => msg.includes('6–12'))).toBe(true)

    const long = [
      ...validDemoSteps(),
      { type: 'line', x1: 40, y1: 50, x2: 90, y2: 50, color: '#94a3b8' },
      { type: 'line', x1: 40, y1: 60, x2: 90, y2: 60, color: '#94a3b8' },
      { type: 'line', x1: 40, y1: 70, x2: 90, y2: 70, color: '#94a3b8' },
      { type: 'line', x1: 40, y1: 80, x2: 90, y2: 80, color: '#94a3b8' },
      { type: 'line', x1: 40, y1: 90, x2: 90, y2: 90, color: '#94a3b8' },
    ]
    expect(validateDrawing(long).some((msg) => msg.includes('6–12'))).toBe(true)
  })

  it('rejects unknown primitive types, disallowed colors, and disallowed fills', () => {
    const steps = validDemoSteps()
    steps[0] = { type: 'polygon', points: [[50, 50]], color: '#1e293b' }
    steps[1] = { type: 'circle', cx: 110, cy: 175, d: 26, color: '#000000' }
    steps[2] = { type: 'line', x1: 110, y1: 188, x2: 110, y2: 235, color: '#1e293b', fill: '#fef3c7' }
    steps[4] = { type: 'circle', cx: 295, cy: 75, d: 38, color: '#d97706', fill: '#ff00ff' }
    const errors = validateDrawing(steps)
    expect(errors.some((msg) => msg.includes('.type invalid'))).toBe(true)
    expect(errors.some((msg) => msg.includes('.color invalid'))).toBe(true)
    expect(errors.some((msg) => msg.includes('only allowed on rect or circle'))).toBe(true)
    expect(errors.some((msg) => msg.includes('.fill invalid'))).toBe(true)
  })

  it('rejects out-of-bounds shapes including rect edges and circle diameter extents', () => {
    const steps = validDemoSteps()
    steps[0] = { type: 'line', x1: 30, y1: 235, x2: 360, y2: 235, color: '#94a3b8' }
    steps[1] = { type: 'rect', x: 300, y: 200, w: 80, h: 80, color: '#2563eb' }
    steps[4] = { type: 'circle', cx: 350, cy: 75, d: 40, color: '#d97706' }
    const errors = validateDrawing(steps)
    expect(errors.some((msg) => msg.includes('.x1 out of safe bounds'))).toBe(true)
    expect(errors.some((msg) => msg.includes('right edge x + w'))).toBe(true)
    expect(errors.some((msg) => msg.includes('bottom edge y + h'))).toBe(true)
    expect(errors.some((msg) => msg.includes('horizontal bounds'))).toBe(true)
  })

  it('rejects curves with fewer than 3 points, long text, bad sizes, and overlapping text', () => {
    const steps = validDemoSteps()
    steps[0] = { type: 'curve', points: [[40, 200], [300, 200]], color: '#16a34a' }
    steps[3] = { type: 'text', x: 200, y: 200, text: '這是一段超過十個字的標籤文字', color: '#2563eb', size: 24 }
    steps[5] = { type: 'text', x: 205, y: 202, text: '重疊文字', color: '#d97706', size: 16 }
    const errors = validateDrawing(steps)
    expect(errors.some((msg) => msg.includes('at least 3 points'))).toBe(true)
    expect(errors.some((msg) => msg.includes('exceeds 10 chars'))).toBe(true)
    expect(errors.some((msg) => msg.includes('.size must be between'))).toBe(true)
    expect(errors.some((msg) => msg.includes('text overlap'))).toBe(true)
  })
})

describe('countMora', () => {
  it('counts morae accurately for sokuon, chouon, hatsuon, and youon', () => {
    expect(countMora('みあげる')).toBe(4)
    expect(countMora('あそぶ')).toBe(3)
    expect(countMora('ちょっと')).toBe(3)
    expect(countMora('シーディー')).toBe(4)
    expect(countMora('きょうしつ')).toBe(4)
    expect(countMora('ぎゅうにゅう')).toBe(4)
    expect(countMora('せんせい')).toBe(4)
    expect(countMora('～さん')).toBe(0)
  })
})

describe('validateDrawingEntry', () => {
  function validEntry() {
    return [
      {
        id: 'v_0001',
        word: '見上げる',
        reading: 'みあげる',
        pitch: [0, 1, 1, 1],
        meaning: '抬頭看、仰望',
        mnemonic: '把視線「舉」起來看，就是抬頭仰望。',
        example: {
          jp: '夜空を見上げる。',
          zh: '仰望夜空。',
        },
        canvas: { width: 400, height: 300 },
        steps: validDemoSteps(),
      },
    ]
  }

  it('accepts a valid 1-element drawing entry record', () => {
    const entry = validEntry()
    expect(validateDrawingEntry(entry)).toEqual([])
    expect(() => assertValidDrawingEntry(entry)).not.toThrow()
  })

  it('rejects pitch length mismatch, non-kana reading, missing example/canvas, and bad steps', () => {
    const bad = validEntry()
    bad[0].reading = '～みあげる'
    bad[0].pitch = [0, 1]
    bad[0].canvas = { width: 300, height: 200 }
    bad[0].example = { jp: '', zh: '翻譯' }
    bad[0].steps = bad[0].steps.slice(0, 3)

    const errors = validateDrawingEntry(bad)
    expect(errors.some((msg) => msg.includes('pure hiragana/katakana'))).toBe(true)
    expect(errors.some((msg) => msg.includes('canvas'))).toBe(true)
    expect(errors.some((msg) => msg.includes('example.jp'))).toBe(true)
    expect(errors.some((msg) => msg.includes('6–12'))).toBe(true)

    const mismatch = validEntry()
    mismatch[0].pitch = [0, 1]
    expect(validateDrawingEntry(mismatch).some((msg) => msg.includes('mora count'))).toBe(true)
  })
})
