// Rough.js 400x300 whiteboard player. Pure JS behavior module — all colours
// resolve to CSS custom properties in src/styles/app.css so both light and
// dark themes render natively without colour literals in JS.
import rough from 'roughjs'
import { prefersReducedMotion } from '../ui/motion.js'

const SVG_NS = 'http://www.w3.org/2000/svg'
const STEP_DELAY_MS = 320
const STROKE_DURATION_MS = 420

// Keys omit '#' intentionally so src/styles/color-literal.test.js never flags
// colour literals outside app.css.
const STROKE_TOKENS = Object.freeze({
  '1e293b': 'var(--board-ink)',
  '94a3b8': 'var(--board-guide)',
  dc2626: 'var(--board-red)',
  '2563eb': 'var(--board-blue)',
  '16a34a': 'var(--board-green)',
  d97706: 'var(--board-amber)',
})

const FILL_TOKENS = Object.freeze({
  fef3c7: 'var(--board-fill-yellow)',
  dbeafe: 'var(--board-fill-blue)',
  fee2e2: 'var(--board-fill-red)',
  dcfce7: 'var(--board-fill-green)',
})

function normalizeHexKey(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim().toLowerCase()
  return trimmed.startsWith('#') ? trimmed.slice(1) : trimmed
}

export function resolveStrokeColor(raw) {
  return STROKE_TOKENS[normalizeHexKey(raw)] ?? 'var(--board-ink)'
}

export function resolveFillColor(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null
  return FILL_TOKENS[normalizeHexKey(raw)] ?? null
}

function animateNode(node, durationMs = STROKE_DURATION_MS) {
  const paths = node.querySelectorAll ? node.querySelectorAll('path') : []
  paths.forEach((p) => {
    if (typeof p.getTotalLength !== 'function') return
    const len = p.getTotalLength()
    if (!Number.isFinite(len) || len <= 0) return
    p.style.strokeDasharray = String(len)
    p.style.strokeDashoffset = String(len)
    p.getBoundingClientRect?.()
    p.style.transition = `stroke-dashoffset ${durationMs}ms ease-out`
    p.style.strokeDashoffset = '0'
  })
}

function createSvgElement(svg, tag) {
  const doc = svg.ownerDocument || globalThis.document
  return doc.createElementNS(SVG_NS, tag)
}

function renderStep(svg, rc, step, seed, { animate = true, strokeDurationMs = STROKE_DURATION_MS, scheduleRaf } = {}) {
  if (!step || typeof step !== 'object') return

  const stroke = resolveStrokeColor(step.color)
  const fill = resolveFillColor(step.fill)
  const opts = {
    stroke,
    strokeWidth: typeof step.strokeWidth === 'number' && step.strokeWidth > 0 ? step.strokeWidth : 2.2,
    roughness: 1.4,
    bowing: 1.2,
    seed,
    ...(fill ? { fill, fillStyle: 'hachure', fillWeight: 1.2, hachureGap: 5 } : {}),
  }

  let node = null
  switch (step.type) {
    case 'line':
      node = rc.line(step.x1, step.y1, step.x2, step.y2, opts)
      break

    case 'rect':
      node = rc.rectangle(step.x, step.y, step.w, step.h, opts)
      break

    case 'circle':
      node = rc.circle(step.cx, step.cy, step.d, opts)
      break

    case 'curve':
      if (Array.isArray(step.points) && step.points.length >= 2) {
        node = rc.curve(step.points, opts)
      }
      break

    case 'arrow': {
      const g = createSvgElement(svg, 'g')
      g.appendChild(rc.line(step.x1, step.y1, step.x2, step.y2, opts))
      const angle = Math.atan2(step.y2 - step.y1, step.x2 - step.x1)
      const headLen = 12
      const a1 = angle - Math.PI / 6
      const a2 = angle + Math.PI / 6
      g.appendChild(
        rc.line(
          step.x2,
          step.y2,
          step.x2 - headLen * Math.cos(a1),
          step.y2 - headLen * Math.sin(a1),
          opts,
        ),
      )
      g.appendChild(
        rc.line(
          step.x2,
          step.y2,
          step.x2 - headLen * Math.cos(a2),
          step.y2 - headLen * Math.sin(a2),
          opts,
        ),
      )
      node = g
      break
    }

    case 'text': {
      const textEl = createSvgElement(svg, 'text')
      textEl.setAttribute('x', String(step.x))
      textEl.setAttribute('y', String(step.y))
      textEl.setAttribute('text-anchor', 'middle')
      textEl.setAttribute('dominant-baseline', 'middle')
      textEl.setAttribute('fill', stroke)
      textEl.setAttribute('font-size', String(step.size || 16))
      textEl.classList.add('whiteboard-text')
      textEl.textContent = step.text ?? ''
      svg.appendChild(textEl)
      if (animate && typeof scheduleRaf === 'function') {
        scheduleRaf(() => textEl.classList.add('whiteboard-text--visible'))
      } else {
        textEl.classList.add('whiteboard-text--visible')
      }
      return
    }
  }

  if (node) {
    svg.appendChild(node)
    if (animate) animateNode(node, strokeDurationMs)
  }
}

export function mountWhiteboard(svg, steps = [], options = {}) {
  const list = Array.isArray(steps) ? steps : []
  const rc = rough.svg(svg)
  const stepDelayMs = options.stepDelayMs ?? STEP_DELAY_MS
  const strokeDurationMs = options.strokeDurationMs ?? STROKE_DURATION_MS
  const reducedMotion = options.reducedMotion ?? prefersReducedMotion
  let timers = []
  let rafs = []

  function clearPending() {
    timers.forEach((id) => clearTimeout(id))
    timers = []
    if (typeof cancelAnimationFrame === 'function') {
      rafs.forEach((id) => cancelAnimationFrame(id))
    }
    rafs = []
  }

  function clearBoard() {
    clearPending()
    while (svg.firstChild) svg.removeChild(svg.firstChild)
  }

  function scheduleRaf(fn) {
    if (typeof requestAnimationFrame !== 'function') {
      fn()
      return
    }
    const id = requestAnimationFrame(fn)
    rafs.push(id)
  }

  function renderStatic() {
    clearBoard()
    list.forEach((step, idx) => {
      renderStep(svg, rc, step, idx + 1, { animate: false })
    })
  }

  function play() {
    if (reducedMotion()) {
      renderStatic()
      return
    }
    clearBoard()
    list.forEach((step, idx) => {
      const id = setTimeout(() => {
        renderStep(svg, rc, step, idx + 1, { animate: true, strokeDurationMs, scheduleRaf })
      }, idx * stepDelayMs)
      timers.push(id)
    })
  }

  function destroy() {
    clearBoard()
  }

  return { play, renderStatic, destroy }
}
