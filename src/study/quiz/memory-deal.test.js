import { describe, expect, it } from 'vitest'
import {
  CHECK_FLIP_DELAY_MS,
  DEAL_STAGGER_MS,
  DEAL_TOTAL_MS,
  FLIP_DOWN_MS,
  FLIP_DURATION_MS,
  FLIP_STAGGER_MS,
  MEMORY_HOLD_MS,
  measureDealOffsets,
} from './memory-deal.js'

describe('memory deal helper', () => {
  it('computes pixel deltas from the pile centre to each slot centre', () => {
    const pile = { getBoundingClientRect: () => ({ left: 150, top: 300, width: 100, height: 120 }) }
    const slots = [
      { getBoundingClientRect: () => ({ left: 20, top: 100, width: 80, height: 100 }) },
      { getBoundingClientRect: () => ({ left: 160, top: 100, width: 80, height: 100 }) },
      { getBoundingClientRect: () => ({ left: 300, top: 100, width: 80, height: 100 }) },
    ]
    expect(measureDealOffsets(pile, slots)).toEqual([
      { dx: 140, dy: 210 },
      { dx: 0, dy: 210 },
      { dx: -140, dy: 210 },
    ])
  })

  it('falls back cleanly when DOM rects are missing (SSR / unmounted)', () => {
    expect(measureDealOffsets(null, null)).toEqual([
      { dx: 0, dy: 140 },
      { dx: 0, dy: 140 },
      { dx: 0, dy: 140 },
    ])
  })

  it('exports the 3s hold and cushioned deal / flip timings', () => {
    expect(DEAL_STAGGER_MS).toBe(360)
    expect(DEAL_TOTAL_MS).toBeGreaterThanOrEqual(DEAL_STAGGER_MS * 2 + 480 + 80)
    expect(MEMORY_HOLD_MS).toBe(3000)
    expect(FLIP_DOWN_MS).toBeGreaterThanOrEqual(FLIP_STAGGER_MS * 2 + FLIP_DURATION_MS + 80)
    expect(CHECK_FLIP_DELAY_MS).toBeGreaterThanOrEqual(FLIP_DURATION_MS)
  })
})
