// The Vue-facing effects API. A game view asks for an effect on a DOM element
// (or a pair of them); this module turns that into viewport coordinates and a
// message to the effects scene. `react` reads a dispatch envelope and fires the
// matching burst / score / miss, so every game gets the same feel from one call.

export function interpretEnvelope(res) {
  const event = res && res.ok ? res.result?.event : null
  if (!event) return { kind: 'none' }
  if (typeof event.life === 'number' && event.life < 0) return { kind: 'bad' }
  if (typeof event.score === 'number' && event.score > 0) {
    const streak = res.result?.round?.streak ?? 0
    return { kind: 'good', score: event.score, combo: streak >= 3 ? streak : 0 }
  }
  return { kind: 'none' }
}

export function centerOf(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }
}

export function createFxApi(send) {
  const api = {
    burstEl(el, opts) {
      const c = centerOf(el)
      if (c) send('burstAt', c.x, c.y, opts)
    },
    burstPoint(x, y, opts) {
      send('burstAt', x, y, opts)
    },
    floatEl(el, text, opts) {
      const c = centerOf(el)
      if (c) send('floatTextAt', c.x, c.y - c.h * 0.3, text, opts)
    },
    arcEls(a, b, opts) {
      const ca = centerOf(a)
      const cb = centerOf(b)
      if (ca && cb) send('arcBetween', ca.x, ca.y, cb.x, cb.y, opts)
    },
    missEl(el) {
      const c = centerOf(el)
      if (c) send('missAt', c.x, c.y)
    },
    hintEl(el) {
      const c = centerOf(el)
      if (c) send('hintAt', c.x, c.y)
    },
    celebrate() {
      send('celebrate')
    },
    // Fire the effect a dispatch result calls for, at `el`.
    react(el, res) {
      const out = interpretEnvelope(res)
      if (out.kind === 'good') {
        api.burstEl(el, { tone: out.combo >= 5 ? 'gold' : 'accent', count: out.combo >= 3 ? 24 : 14 })
        api.floatEl(el, out.combo >= 3 ? `COMBO ×${out.combo}` : `+${out.score}`, { tone: out.combo >= 3 ? 'fire' : 'gold' })
      } else if (out.kind === 'bad') {
        api.missEl(el)
      }
      return out
    },
  }
  return api
}

// Every effect is a no-op until the overlay is mounted (SSR, unit tests, or a
// browser where Phaser failed to load), so a game view never has to check.
export const NOOP_FX = createFxApi(() => {})
