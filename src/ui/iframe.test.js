import { describe, expect, it } from 'vitest'
import { isInIframe } from './iframe.js'

describe('isInIframe', () => {
  it('returns false when window is missing or has no top reference', () => {
    expect(isInIframe(undefined)).toBe(false)
    expect(isInIframe({})).toBe(false)
  })

  it('returns false when window is the top-level window', () => {
    const win = {}
    win.self = win
    win.top = win
    expect(isInIframe(win)).toBe(false)
  })

  it('returns true when embedded inside an iframe', () => {
    const parent = {}
    const win = { top: parent }
    win.self = win
    expect(isInIframe(win)).toBe(true)
    expect(isInIframe({ top: parent })).toBe(true)
  })

  it('returns true when accessing top throws for cross-origin frames', () => {
    const win = {
      get top() {
        throw new DOMException('Blocked a frame with origin')
      },
    }
    expect(isInIframe(win)).toBe(true)
  })
})
