import { describe, expect, it } from 'vitest'
import { HOLIDAY_STEP_DELAY_MS, HOLIDAY_STROKE_DURATION_MS } from './holiday-drawings.js'
import {
  HOLIDAYS,
  HOLIDAY_IDS,
  holidayById,
  holidayForDate,
  holidaysForDate,
  resolveActiveHoliday,
} from './holidays.js'

const VALID_TYPES = new Set(['line', 'rect', 'circle', 'curve', 'arrow'])
const VALID_COLORS = new Set(['1e293b', '94a3b8', 'dc2626', '2563eb', '16a34a', 'd97706'])
const VALID_FILLS = new Set(['fef3c7', 'dbeafe', 'fee2e2', 'dcfce7'])

function inBounds(x, y) {
  return x >= 35 && x <= 365 && y >= 35 && y <= 265
}

describe('holiday abstract 400x300 drawings', () => {
  it('defines all 18 holidays with unique IDs and slow reveal timings', () => {
    expect(HOLIDAYS.length).toBe(18)
    expect(new Set(HOLIDAY_IDS).size).toBe(18)
    expect(HOLIDAY_STEP_DELAY_MS).toBeGreaterThanOrEqual(600)
    expect(HOLIDAY_STROKE_DURATION_MS).toBeGreaterThanOrEqual(800)
  })

  it('keeps every primitive abstract (no text), inside [35..365] x [35..265], with valid tokens', () => {
    for (const holiday of HOLIDAYS) {
      expect(holiday.steps.length, holiday.id).toBeGreaterThanOrEqual(14)
      expect(holiday.steps.length, holiday.id).toBeLessThanOrEqual(30)
      for (const step of holiday.steps) {
        expect(VALID_TYPES.has(step.type), `${holiday.id}: ${step.type}`).toBe(true)
        expect(VALID_COLORS.has(step.color), `${holiday.id} color ${step.color}`).toBe(true)
        if (step.fill != null) {
          expect(VALID_FILLS.has(step.fill), `${holiday.id} fill ${step.fill}`).toBe(true)
        }
        if (step.type === 'line' || step.type === 'arrow') {
          expect(inBounds(step.x1, step.y1), `${holiday.id} p1`).toBe(true)
          expect(inBounds(step.x2, step.y2), `${holiday.id} p2`).toBe(true)
        } else if (step.type === 'rect') {
          expect(inBounds(step.x, step.y), `${holiday.id} rect min`).toBe(true)
          expect(inBounds(step.x + step.w, step.y + step.h), `${holiday.id} rect max`).toBe(true)
        } else if (step.type === 'circle') {
          const r = step.d / 2
          expect(inBounds(step.cx - r, step.cy - r), `${holiday.id} circle min`).toBe(true)
          expect(inBounds(step.cx + r, step.cy + r), `${holiday.id} circle max`).toBe(true)
        } else if (step.type === 'curve') {
          expect(step.points.length).toBeGreaterThanOrEqual(2)
          for (const [px, py] of step.points) {
            expect(inBounds(px, py), `${holiday.id} curve (${px},${py})`).toBe(true)
          }
        }
      }
    }
  })
})

describe('holiday calendar resolver', () => {
  it('resolves every one of the 18 holidays on its exact calendar date', () => {
    const cases = [
      ['2026-01-01', 'new-year'],
      ['2026-02-14', 'valentines'],
      ['2026-04-01', 'april-fools'],
      ['2026-05-10', 'mothers-day'],
      ['2026-06-21', 'fathers-day'],
      ['2026-05-01', 'labor-day'],
      ['2026-04-03', 'good-friday'],
      ['2026-11-01', 'all-saints'],
      ['2026-12-31', 'new-years-eve'],
      ['2026-11-27', 'black-friday'],
      ['2026-02-17', 'spring-festival'],
      ['2027-02-06', 'spring-festival'],
      ['2030-02-03', 'spring-festival'],
      ['2026-04-05', 'qingming'],
      ['2028-04-04', 'qingming'],
      ['2026-06-19', 'dragon-boat'],
      ['2026-09-25', 'mid-autumn'],
      ['2026-10-19', 'double-ninth-next'],
      ['2026-12-25', 'christmas'],
      ['2026-12-26', 'boxing-day'],
      ['2026-11-26', 'thanksgiving'],
    ]

    const hitIds = new Set()
    for (const [iso, expectedId] of cases) {
      const [y, m, d] = iso.split('-').map(Number)
      const list = holidaysForDate(new Date(y, m - 1, d, 12, 0, 0))
      expect(list.some((h) => h.id === expectedId), `${iso} -> ${expectedId}`).toBe(true)
      expect(holidayForDate(new Date(y, m - 1, d, 12, 0, 0))?.id).toBeTruthy()
      hitIds.add(expectedId)
    }
    expect(hitIds.size).toBe(18)
  })

  it('supports fallback lunar calculation outside the lookup table (e.g. 2036)', () => {
    // 2036-01-28 is Chinese New Year 2036 (lunar 1/1)
    const cny2036 = holidayForDate(new Date(2036, 0, 28, 12, 0, 0))
    expect(cny2036?.id).toBe('spring-festival')
  })

  it('returns null on ordinary non-holiday dates and supports manual preview override', () => {
    const ordinary = new Date(2026, 6, 15, 12, 0, 0) // 2026-07-15
    expect(holidayForDate(ordinary)).toBeNull()
    expect(holidayForDate(new Date(2026, 10, 30, 12, 0, 0))).toBeNull()

    expect(holidayById('christmas')?.name).toBe('聖誕節')
    expect(holidayById('nope')).toBeNull()

    expect(resolveActiveHoliday('christmas', ordinary)?.id).toBe('christmas')
    expect(resolveActiveHoliday(null, ordinary)).toBeNull()
    expect(resolveActiveHoliday(null, new Date(2026, 11, 25, 12, 0, 0))?.id).toBe('christmas')
  })
})
