// Holiday calendar definitions and date resolver for the 18 home whiteboards.
// Supports fixed Gregorian dates, floating US/HK weekdays, Easter (Good Friday),
// Qingming solar term, and Chinese lunar holidays (lookup table 2024–2035 with
// Intl 'en-u-ca-chinese' fallback). Pure JS; no DOM or Vue dependency.
import { HOLIDAY_DRAWINGS } from './holiday-drawings.js'

const HOLIDAY_META = [
  { id: 'new-year', name: '元旦／新年', subtitle: "New Year's Day" },
  { id: 'valentines', name: '情人節', subtitle: "Valentine's Day" },
  { id: 'april-fools', name: '愚人節', subtitle: "April Fools' Day" },
  { id: 'mothers-day', name: '母親節', subtitle: "Mother's Day" },
  { id: 'fathers-day', name: '父親節', subtitle: "Father's Day" },
  { id: 'labor-day', name: '勞動節', subtitle: 'Labor Day' },
  { id: 'good-friday', name: '耶穌受難日', subtitle: 'Good Friday' },
  { id: 'all-saints', name: '諸聖節', subtitle: "All Saints' Day" },
  { id: 'new-years-eve', name: '新年前夜', subtitle: "New Year's Eve" },
  { id: 'black-friday', name: '黑色星期五', subtitle: 'Black Friday' },
  { id: 'spring-festival', name: '春節', subtitle: 'Chinese New Year' },
  { id: 'qingming', name: '清明節', subtitle: 'Qingming Festival' },
  { id: 'dragon-boat', name: '端午節', subtitle: 'Dragon Boat Festival' },
  { id: 'mid-autumn', name: '中秋節', subtitle: 'Mid-Autumn Festival' },
  { id: 'double-ninth-next', name: '重陽節翌日', subtitle: 'Day after Chung Yeung' },
  { id: 'christmas', name: '聖誕節', subtitle: 'Christmas Day' },
  { id: 'boxing-day', name: '聖誕節翌日', subtitle: 'Boxing Day' },
  { id: 'thanksgiving', name: '感恩節', subtitle: 'Thanksgiving' },
]

export const HOLIDAYS = Object.freeze(
  HOLIDAY_META.map((item) =>
    Object.freeze({
      ...item,
      steps: HOLIDAY_DRAWINGS[item.id] ?? [],
    }),
  ),
)

export const HOLIDAY_IDS = Object.freeze(HOLIDAYS.map((item) => item.id))

const BY_ID = new Map(HOLIDAYS.map((item) => [item.id, item]))

export function holidayById(id) {
  return typeof id === 'string' ? BY_ID.get(id) ?? null : null
}

// Verified HKO / Asia/Hong_Kong Gregorian dates for Chinese lunar holidays.
const LUNAR_TABLE = Object.freeze({
  2024: { springFestival: [2, 10], dragonBoat: [6, 10], midAutumn: [9, 17], doubleNinth: [10, 11] },
  2025: { springFestival: [1, 29], dragonBoat: [5, 31], midAutumn: [10, 6], doubleNinth: [10, 29] },
  2026: { springFestival: [2, 17], dragonBoat: [6, 19], midAutumn: [9, 25], doubleNinth: [10, 18] },
  2027: { springFestival: [2, 6], dragonBoat: [6, 9], midAutumn: [9, 15], doubleNinth: [10, 8] },
  2028: { springFestival: [1, 26], dragonBoat: [5, 28], midAutumn: [10, 3], doubleNinth: [10, 26] },
  2029: { springFestival: [2, 13], dragonBoat: [6, 16], midAutumn: [9, 22], doubleNinth: [10, 16] },
  2030: { springFestival: [2, 3], dragonBoat: [6, 5], midAutumn: [9, 12], doubleNinth: [10, 5] },
  2031: { springFestival: [1, 23], dragonBoat: [6, 24], midAutumn: [10, 1], doubleNinth: [10, 24] },
  2032: { springFestival: [2, 11], dragonBoat: [6, 12], midAutumn: [9, 19], doubleNinth: [10, 12] },
  2033: { springFestival: [1, 31], dragonBoat: [6, 1], midAutumn: [9, 8], doubleNinth: [10, 1] },
  2034: { springFestival: [2, 19], dragonBoat: [6, 20], midAutumn: [9, 27], doubleNinth: [10, 20] },
  2035: { springFestival: [2, 8], dragonBoat: [6, 10], midAutumn: [9, 16], doubleNinth: [10, 9] },
})

export function nthWeekdayOfMonth(year, month, weekday, nth) {
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const offset = (weekday - firstWeekday + 7) % 7
  return 1 + offset + (nth - 1) * 7
}

export function easterSunday(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { month, day }
}

export function qingmingDay(year) {
  const y = year % 100
  const c = year >= 2000 ? 4.81 : 5.59
  return Math.floor(y * 0.2422 + c) - Math.floor(y / 4)
}

function sameMonthDay(a, b) {
  return Boolean(a && b && a.month === b.month && a.day === b.day)
}

function addDaysLocal(year, month, day, delta) {
  const dt = new Date(year, month - 1, day + delta)
  return { year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate() }
}

let lunarFormatter = null
function chineseLunarParts(year, month, day) {
  try {
    if (!lunarFormatter) {
      lunarFormatter = new Intl.DateTimeFormat('en-u-ca-chinese', {
        timeZone: 'Asia/Hong_Kong',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      })
    }
    const parts = lunarFormatter.formatToParts(new Date(Date.UTC(year, month - 1, day, 4, 0, 0)))
    const map = {}
    for (const part of parts) map[part.type] = part.value
    return { month: map.month, day: Number(map.day) }
  } catch {
    return null
  }
}

export function holidaysForDate(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return []
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = date.getDay()
  const today = { month, day }
  const matches = []

  // Fixed Gregorian holidays
  if (month === 1 && day === 1) matches.push(BY_ID.get('new-year'))
  if (month === 2 && day === 14) matches.push(BY_ID.get('valentines'))
  if (month === 4 && day === 1) matches.push(BY_ID.get('april-fools'))
  if (month === 5 && day === 1) matches.push(BY_ID.get('labor-day'))
  if (month === 11 && day === 1) matches.push(BY_ID.get('all-saints'))
  if (month === 12 && day === 25) matches.push(BY_ID.get('christmas'))
  if (month === 12 && day === 26) matches.push(BY_ID.get('boxing-day'))
  if (month === 12 && day === 31) matches.push(BY_ID.get('new-years-eve'))

  // Floating weekday holidays
  if (month === 5 && weekday === 0 && day === nthWeekdayOfMonth(year, 5, 0, 2)) {
    matches.push(BY_ID.get('mothers-day'))
  }
  if (month === 6 && weekday === 0 && day === nthWeekdayOfMonth(year, 6, 0, 3)) {
    matches.push(BY_ID.get('fathers-day'))
  }
  const thanksgivingDay = nthWeekdayOfMonth(year, 11, 4, 4)
  if (month === 11 && day === thanksgivingDay) {
    matches.push(BY_ID.get('thanksgiving'))
  }
  if (month === 11 && day === thanksgivingDay + 1) {
    matches.push(BY_ID.get('black-friday'))
  }

  // Good Friday (Easter Sunday - 2 days)
  const easter = easterSunday(year)
  const goodFriday = addDaysLocal(year, easter.month, easter.day, -2)
  if (goodFriday.year === year && sameMonthDay(today, goodFriday)) {
    matches.push(BY_ID.get('good-friday'))
  }

  // Qingming solar term
  if (month === 4 && day === qingmingDay(year)) {
    matches.push(BY_ID.get('qingming'))
  }

  // Chinese lunar holidays
  const table = LUNAR_TABLE[year]
  if (table) {
    if (month === table.springFestival[0] && day === table.springFestival[1]) {
      matches.push(BY_ID.get('spring-festival'))
    }
    if (month === table.dragonBoat[0] && day === table.dragonBoat[1]) {
      matches.push(BY_ID.get('dragon-boat'))
    }
    if (month === table.midAutumn[0] && day === table.midAutumn[1]) {
      matches.push(BY_ID.get('mid-autumn'))
    }
    const nextDay = addDaysLocal(year, table.doubleNinth[0], table.doubleNinth[1], 1)
    if (nextDay.year === year && sameMonthDay(today, nextDay)) {
      matches.push(BY_ID.get('double-ninth-next'))
    }
  } else {
    const lunar = chineseLunarParts(year, month, day)
    if (lunar) {
      if (lunar.month === '1' && lunar.day === 1) matches.push(BY_ID.get('spring-festival'))
      if (lunar.month === '5' && lunar.day === 5) matches.push(BY_ID.get('dragon-boat'))
      if (lunar.month === '8' && lunar.day === 15) matches.push(BY_ID.get('mid-autumn'))
    }
    const yesterday = addDaysLocal(year, month, day, -1)
    const yLunar = chineseLunarParts(yesterday.year, yesterday.month, yesterday.day)
    if (yLunar && yLunar.month === '9' && yLunar.day === 9) {
      matches.push(BY_ID.get('double-ninth-next'))
    }
  }

  return matches.filter(Boolean)
}

export function holidayForDate(date = new Date()) {
  return holidaysForDate(date)[0] ?? null
}

export function resolveActiveHoliday(previewId, date = new Date()) {
  const preview = holidayById(previewId)
  if (preview) return preview
  return holidayForDate(date)
}
