import { describe, expect, it, vi } from 'vitest'
import { mountWhiteboard, resolveFillColor, resolveStrokeColor } from './whiteboard.js'

const HASH = '#'

function createFakeSvg() {
  function makeNode(tag) {
    return {
      tagName: tag,
      attrs: {},
      style: {},
      children: [],
      classList: {
        items: new Set(),
        add(name) {
          this.items.add(name)
        },
        contains(name) {
          return this.items.has(name)
        },
      },
      setAttribute(k, v) {
        this.attrs[k] = v
      },
      appendChild(child) {
        this.children.push(child)
        return child
      },
      removeChild(child) {
        this.children = this.children.filter((c) => c !== child)
      },
      querySelectorAll(selector) {
        const out = []
        for (const child of this.children) {
          if (child.tagName === selector) out.push(child)
          if (typeof child.querySelectorAll === 'function') {
            out.push(...child.querySelectorAll(selector))
          }
        }
        return out
      },
      get firstChild() {
        return this.children[0] ?? null
      },
      getTotalLength() {
        return 42
      },
      getBoundingClientRect() {
        return { width: 10, height: 10 }
      },
    }
  }

  const fakeDoc = {
    createElementNS(_ns, tag) {
      return makeNode(tag)
    },
  }
  const svg = makeNode('svg')
  svg.ownerDocument = fakeDoc
  return svg
}

describe('whiteboard colour tokens', () => {
  it('maps allowed stroke and fill hexes to CSS custom properties', () => {
    expect(resolveStrokeColor(`${HASH}1e293b`)).toBe('var(--board-ink)')
    expect(resolveStrokeColor(`${HASH}94A3B8`)).toBe('var(--board-guide)')
    expect(resolveStrokeColor(`${HASH}dc2626`)).toBe('var(--board-red)')
    expect(resolveStrokeColor(`${HASH}2563eb`)).toBe('var(--board-blue)')
    expect(resolveStrokeColor(`${HASH}16a34a`)).toBe('var(--board-green)')
    expect(resolveStrokeColor(`${HASH}d97706`)).toBe('var(--board-amber)')
    expect(resolveStrokeColor('unknown')).toBe('var(--board-ink)')

    expect(resolveFillColor(`${HASH}fef3c7`)).toBe('var(--board-fill-yellow)')
    expect(resolveFillColor(`${HASH}dbeafe`)).toBe('var(--board-fill-blue)')
    expect(resolveFillColor(`${HASH}fee2e2`)).toBe('var(--board-fill-red)')
    expect(resolveFillColor(`${HASH}dcfce7`)).toBe('var(--board-fill-green)')
    expect(resolveFillColor(null)).toBeNull()
  })
})

describe('mountWhiteboard', () => {
  const steps = [
    { type: 'line', x1: 40, y1: 235, x2: 360, y2: 235, color: `${HASH}94a3b8` },
    { type: 'rect', x: 50, y: 100, w: 90, h: 60, color: `${HASH}2563eb`, fill: `${HASH}dbeafe` },
    { type: 'circle', cx: 220, cy: 130, d: 40, color: `${HASH}d97706`, fill: `${HASH}fef3c7` },
    { type: 'arrow', x1: 145, y1: 130, x2: 195, y2: 130, color: `${HASH}dc2626`, strokeWidth: 2.5 },
    { type: 'curve', points: [[60, 200], [180, 160], [300, 200]], color: `${HASH}16a34a` },
    { type: 'text', x: 200, y: 255, text: '記憶圖', color: `${HASH}1e293b`, size: 16 },
  ]

  it('renders all 6 primitives immediately in renderStatic and cleans up on destroy', () => {
    const svg = createFakeSvg()
    const ctrl = mountWhiteboard(svg, steps)
    ctrl.renderStatic()
    expect(svg.children).toHaveLength(6)
    const textNode = svg.children[5]
    expect(textNode.tagName).toBe('text')
    expect(textNode.attrs.fill).toBe('var(--board-ink)')
    expect(textNode.attrs['text-anchor']).toBe('middle')
    expect(textNode.classList.contains('whiteboard-text--visible')).toBe(true)

    const paths = svg.querySelectorAll('path')
    expect(paths.length).toBeGreaterThan(5)

    ctrl.destroy()
    expect(svg.children).toHaveLength(0)
  })

  it('plays sequentially with timers when reduced motion is off, and statically when on', () => {
    vi.useFakeTimers()
    try {
      const svg = createFakeSvg()
      const ctrl = mountWhiteboard(svg, steps, { stepDelayMs: 100, reducedMotion: () => false })
      ctrl.play()
      expect(svg.children).toHaveLength(0)
      vi.advanceTimersByTime(1)
      expect(svg.children).toHaveLength(1)
      vi.advanceTimersByTime(500)
      expect(svg.children).toHaveLength(6)
      ctrl.destroy()

      const reduced = mountWhiteboard(svg, steps, { stepDelayMs: 100, reducedMotion: () => true })
      reduced.play()
      expect(svg.children).toHaveLength(6)
      reduced.destroy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('forwards custom strokeDurationMs to rendered path transitions', () => {
    vi.useFakeTimers()
    try {
      const svg = createFakeSvg()
      const ctrl = mountWhiteboard(svg, [steps[0]], {
        stepDelayMs: 50,
        strokeDurationMs: 920,
        reducedMotion: () => false,
      })
      ctrl.play()
      vi.advanceTimersByTime(1)
      const paths = svg.querySelectorAll('path')
      expect(paths.length).toBeGreaterThan(0)
      expect(paths[0].style.transition).toBe('stroke-dashoffset 920ms ease-out')
      ctrl.destroy()
    } finally {
      vi.useRealTimers()
    }
  })
})
