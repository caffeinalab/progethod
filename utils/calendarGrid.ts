import { addDays, endOfMonth, endOfWeek, format, getDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'

/** Italian weekday headers, Monday-first. */
export const WEEKDAY_HEADERS_IT = ['Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do'] as const

export interface CalendarGridBlankCell {
  key: string
  dayNumber: null
}

export interface CalendarGridDayCell {
  key: string
  dayNumber: number
  dateKey: string
  date: Date
  isWeekend: boolean
}

export type CalendarGridCell = CalendarGridBlankCell | CalendarGridDayCell

export interface CalendarGridFullWeekCell extends CalendarGridDayCell {
  isOutsideMonth: boolean
}

function buildDayCell(date: Date): CalendarGridDayCell {
  const dayOfWeek = getDay(date)
  const dateKey = format(date, 'yyyy-MM-dd')
  return {
    key: dateKey,
    dayNumber: date.getDate(),
    dateKey,
    date: new Date(date),
    isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
  }
}

/** Monday-first month grid cells (leading blanks + days of the month). */
export function buildMonthGridCells(monthDate: Date): CalendarGridCell[] {
  const monthStart = startOfMonth(monthDate)
  const monthEnd = endOfMonth(monthDate)
  const startDow = getDay(monthStart)
  const leadingBlanks = startDow === 0 ? 6 : startDow - 1
  const cells: CalendarGridCell[] = []

  for (let blank = 0; blank < leadingBlanks; blank++) {
    cells.push({ key: `blank-${blank}`, dayNumber: null })
  }

  let current = new Date(monthStart)
  while (current <= monthEnd) {
    cells.push(buildDayCell(current))
    current = addDays(current, 1)
  }

  return cells
}

/** First and last day shown by the full-week grid of a month (Monday to Sunday). */
export function getFullWeekGridRange(monthDate: Date): { from: Date, to: Date } {
  return {
    from: startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 }),
    to: endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 }),
  }
}

/** Monday-first month grid whose first and last weeks are completed with the adjacent months' days. */
export function buildFullWeekMonthGridCells(monthDate: Date): CalendarGridFullWeekCell[] {
  const { from, to } = getFullWeekGridRange(monthDate)
  const cells: CalendarGridFullWeekCell[] = []
  let current = from
  while (current <= to) {
    cells.push({ ...buildDayCell(current), isOutsideMonth: !isSameMonth(current, monthDate) })
    current = addDays(current, 1)
  }
  return cells
}
