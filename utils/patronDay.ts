import { format } from 'date-fns'
import { it } from 'date-fns/locale'

export interface MonthDay {
  /** 1-12 */
  month: number
  day: number
}

/** A patron day choice that applies to dates on or after `effectiveFrom` (yyyy-MM-dd). */
export interface PatronDayChange extends MonthDay {
  effectiveFrom: string
}

export interface Holiday {
  date: string
  name: string
}

export const DEFAULT_PATRON_DAY: MonthDay = { month: 12, day: 7 }

// Non-leap on purpose: 29 February is never offered, it would be a holiday only one year in four.
const REFERENCE_YEAR = 2025
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function daysInMonth(month: number): number {
  return new Date(REFERENCE_YEAR, month, 0).getDate()
}

export function isValidMonthDay(value: unknown): value is MonthDay {
  if (!value || typeof value !== 'object') { return false }
  const { month, day } = value as Record<string, unknown>
  return Number.isInteger(month) && Number.isInteger(day)
    && (month as number) >= 1 && (month as number) <= 12
    && (day as number) >= 1 && (day as number) <= daysInMonth(month as number)
}

export function isSameMonthDay(first: MonthDay, second: MonthDay): boolean {
  return first.month === second.month && first.day === second.day
}

export function formatMonthDay(monthDay: MonthDay): string {
  return format(new Date(REFERENCE_YEAR, monthDay.month - 1, monthDay.day), 'd MMMM', { locale: it })
}

export function formatMonthName(month: number): string {
  return format(new Date(REFERENCE_YEAR, month - 1, 1), 'LLLL', { locale: it })
}

/** Drops malformed entries (hand-edited storage, old backups) and keeps the history ordered. */
export function sanitizePatronDayHistory(value: unknown): PatronDayChange[] {
  if (!Array.isArray(value)) { return [] }
  return value
    .filter((change): change is PatronDayChange =>
      isValidMonthDay(change) && typeof change.effectiveFrom === 'string' && DATE_KEY_PATTERN.test(change.effectiveFrom))
    .map(change => ({ effectiveFrom: change.effectiveFrom, month: change.month, day: change.day }))
    .sort((first, second) => first.effectiveFrom.localeCompare(second.effectiveFrom))
}

export function activePatronDay(history: PatronDayChange[], dateKey: string): MonthDay {
  let active: MonthDay = DEFAULT_PATRON_DAY
  for (const change of history) {
    if (change.effectiveFrom > dateKey) { break }
    active = change
  }
  return { month: active.month, day: active.day }
}

/**
 * Applies a new choice from `todayKey` on, leaving earlier dates on the previous choice.
 * Several changes on the same day collapse into one.
 */
export function recordPatronDayChange(history: PatronDayChange[], next: MonthDay, todayKey: string): PatronDayChange[] {
  const earlierChanges = history.filter(change => change.effectiveFrom < todayKey)
  const previous = activePatronDay(earlierChanges, todayKey)
  if (isSameMonthDay(previous, next)) { return earlierChanges }
  return [...earlierChanges, { effectiveFrom: todayKey, month: next.month, day: next.day }]
}

/** Dates (yyyy-MM-dd) that are the patron day under the choice active on that date. */
export function patronDayDates(history: PatronDayChange[], fromYear: number, toYear: number): string[] {
  const candidates = [DEFAULT_PATRON_DAY, ...history]
  const dates = new Set<string>()
  for (let year = fromYear; year <= toYear; year++) {
    for (const candidate of candidates) {
      const dateKey = `${year}-${String(candidate.month).padStart(2, '0')}-${String(candidate.day).padStart(2, '0')}`
      if (isSameMonthDay(activePatronDay(history, dateKey), candidate)) { dates.add(dateKey) }
    }
  }
  return [...dates]
}

/** Public holidays plus the user's patron days; a public holiday on the same date keeps its name. */
export function withPatronDays(publicHolidays: Holiday[], history: PatronDayChange[], patronDayName: string): Holiday[] {
  const currentYear = new Date().getFullYear()
  const holidayYears = publicHolidays.map(holiday => Number(holiday.date.slice(0, 4)))
  const fromYear = Math.min(currentYear - 1, ...holidayYears)
  const toYear = Math.max(currentYear + 1, ...holidayYears)

  const byDate = new Map(publicHolidays.map(holiday => [holiday.date, holiday]))
  for (const dateKey of patronDayDates(history, fromYear, toYear)) {
    if (!byDate.has(dateKey)) { byDate.set(dateKey, { date: dateKey, name: patronDayName }) }
  }
  return [...byDate.values()].sort((first, second) => first.date.localeCompare(second.date))
}
