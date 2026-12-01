import { describe, expect, it } from 'vitest'
import {
  CHECK_FLIP_DELAY_MS,
  DEAL_FLIGHT_MS,
  DEAL_FLIP_DELAY_MS,
  DEAL_FLIP_MS,
  DEAL_STAGGER_MS,
  DEAL_TOTAL_MS,
  FLIP_DOWN_MS,
  FLIP_DURATION_MS,
  FLIP_STAGGER_MS,
  MEMORY_HOLD_MS,
  measureDealOffsets,
} from './memory-deal.js'

describe('memory deal helper', () => {
  it('computes pixel deltas, scale ratio, and fan tilt from the pile centre to each slot centre', () => {
    const pile = { getBoundingClientRect: () => ({ left: 150, top: 300, width: 72, height: 96 }) }
    const slots = [
      { getBoundingClientRect: () => ({ left: 20, top: 100, width: 80, height: 100 }) },
      { getBoundingClientRect: () => ({ left: 146, top: 100, width: 80, height: 100 }) },
      { getBoundingClientRect: () => ({ left: 280, top: 100, width: 80, height: 100 }) },
    ]
    expect(measureDealOffsets(pile, slots)).toEqual([
      { dx: 126, dy: 198, scale: 0.9, rot: -4 },
      { dx: 0, dy: 198, scale: 0.9, rot: 0 },
      { dx: -134, dy: 198, scale: 0.9, rot: 4 },
    ])
  })

  it('falls back cleanly when DOM rects are missing (SSR / unmounted)', () => {
    expect(measureDealOffsets(null, null)).toEqual([
      { dx: 0, dy: 140, scale: 0.88, rot: -4 },
      { dx: 0, dy: 140, scale: 0.88, rot: 0 },
      { dx: 0, dy: 140, scale: 0.88, rot: 4 },
    ])
  })

  it('exports the 3s hold and overlapped deal / flip timings', () => {
    expect(DEAL_STAGGER_MS).toBe(220)
    expect(DEAL_FLIGHT_MS).toBe(460)
    expect(DEAL_FLIP_DELAY_MS + DEAL_FLIP_MS).toBeLessThanOrEqual(DEAL_FLIGHT_MS)
    expect(DEAL_TOTAL_MS).toBeGreaterThanOrEqual(DEAL_STAGGER_MS * 2 + DEAL_FLIGHT_MS + 80)
    expect(MEMORY_HOLD_MS).toBe(3000)
    expect(FLIP_DOWN_MS).toBeGreaterThanOrEqual(FLIP_STAGGER_MS * 2 + FLIP_DURATION_MS + 80)
    expect(CHECK_FLIP_DELAY_MS).toBeGreaterThanOrEqual(FLIP_DURATION_MS)
  })
})
