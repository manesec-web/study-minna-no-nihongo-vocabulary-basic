import { describe, expect, it } from 'vitest'
import { createRegistry } from '../engine/registry.js'
import { createSession } from '../engine/session.js'
import { specs as holidaySpecs } from './holiday.js'

function setup() {
  const reg = createRegistry()
  reg.registerAll(holidaySpecs())
  const session = createSession()
  session.screen = 'home'
  return { reg, session }
}

describe('holiday preview commands', () => {
  it('previews a valid holiday id, increments replay count, and resets to auto on null', () => {
    const { reg, session } = setup()
    expect(session.holidayPreview).toBeNull()
    expect(session.holidayPlayCount).toBe(0)

    const setRes = reg.dispatch(session, 'holiday.preview', { id: 'christmas' })
    expect(setRes.ok).toBe(true)
    expect(session.holidayPreview).toBe('christmas')
    expect(session.holidayPlayCount).toBe(1)

    const replayRes = reg.dispatch(session, 'holiday.replay')
    expect(replayRes.ok).toBe(true)
    expect(session.holidayPlayCount).toBe(2)

    const clearRes = reg.dispatch(session, 'holiday.preview', { id: null })
    expect(clearRes.ok).toBe(true)
    expect(session.holidayPreview).toBeNull()
    expect(session.holidayPlayCount).toBe(3)
  })

  it('rejects unknown holiday ids without mutating session', () => {
    const { reg, session } = setup()
    const bad = reg.dispatch(session, 'holiday.preview', { id: 'unknown-day' })
    expect(bad.ok).toBe(false)
    expect(bad.error.code).toBe('invalid-holiday')
    expect(session.holidayPreview).toBeNull()
    expect(session.holidayPlayCount).toBe(0)
  })
})
