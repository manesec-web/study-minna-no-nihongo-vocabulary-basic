// Pure deal-animation timings and geometry helper for 記憶順序 (memory).
// Keeps DOM rect measurement and fallback math out of the Vue template.

export const DEAL_STAGGER_MS = 220
export const DEAL_FLIGHT_MS = 460
export const DEAL_FLIP_DELAY_MS = 80
export const DEAL_FLIP_MS = 380
export const DEAL_SETTLE_MS = DEAL_FLIGHT_MS
export const DEAL_TOTAL_MS = 1040
export const MEMORY_HOLD_MS = 3000
export const FLIP_STAGGER_MS = 90
export const FLIP_DURATION_MS = 340
export const FLIP_DOWN_MS = 620
export const CHECK_STAGGER_MS = 70
export const CHECK_FLIP_DELAY_MS = 380
export const CHECK_FX_DELAY_MS = 320

const FALLBACK_SCALE = 0.88

function fallbackDealEntry(at, count) {
  return {
    dx: 0,
    dy: 140,
    scale: FALLBACK_SCALE,
    rot: (at - Math.floor(count / 2)) * 4,
  }
}

// Measure each slot's offset, scale ratio, and initial fan angle from the
// bottom card pile so every dealt card glides cleanly out of the pile into
// slot 1, slot 2, and slot 3.
export function measureDealOffsets(pileEl, slotEls, count = 3) {
  const fallback = Array.from({ length: count }, (_v, at) => fallbackDealEntry(at, count))
  if (!pileEl || typeof pileEl.getBoundingClientRect !== 'function' || !slotEls) {
    return fallback
  }
  const pileRect = pileEl.getBoundingClientRect()
  if (pileRect.width === 0 && pileRect.height === 0) return fallback
  const pileX = pileRect.left + pileRect.width / 2
  const pileY = pileRect.top + pileRect.height / 2

  return Array.from({ length: count }, (_v, at) => {
    const slotEl = slotEls[at]
    if (!slotEl || typeof slotEl.getBoundingClientRect !== 'function') {
      return fallbackDealEntry(at, count)
    }
    const r = slotEl.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) return fallbackDealEntry(at, count)
    const rawScale = pileRect.width > 0 && r.width > 0 ? pileRect.width / r.width : FALLBACK_SCALE
    return {
      dx: Math.round(pileX - (r.left + r.width / 2)),
      dy: Math.round(pileY - (r.top + r.height / 2)),
      scale: Number(Math.max(0.65, Math.min(1.15, rawScale)).toFixed(3)),
      rot: (at - Math.floor(count / 2)) * 4,
    }
  })
}
