import type { Session } from '../db'
import { formatMinutes } from './progress'

export type Period = 'week' | 'month'

const STORAGE_KEY = 'ryze.progress.period'

export function loadPeriod(): Period {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'month' ? 'month' : 'week'
  } catch {
    return 'week'
  }
}

export function savePeriod(period: Period): void {
  try {
    localStorage.setItem(STORAGE_KEY, period)
  } catch {
    // private mode etc.: the choice just isn't remembered
  }
}

// Local midnight of the day containing t. Days are keyed by this timestamp.
export function startOfDay(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

// Calendar arithmetic (not + 24 h), so it stays right across daylight-saving changes.
export function addDays(day: number, n: number): number {
  const d = new Date(day)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

// Every day of the week (Mon–Sun) or calendar month containing `now`, `offset` periods back.
export function periodDays(period: Period, now: number, offset = 0): number[] {
  const d = new Date(startOfDay(now))
  if (period === 'week') {
    const monday = addDays(d.getTime(), -((d.getDay() + 6) % 7) - 7 * offset)
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  }
  const first = new Date(d.getFullYear(), d.getMonth() - offset, 1).getTime()
  const length = new Date(d.getFullYear(), d.getMonth() - offset + 1, 0).getDate()
  return Array.from({ length }, (_, i) => addDays(first, i))
}

export function sessionsOn(sessions: Session[], day: number): Session[] {
  const end = addDays(day, 1)
  return sessions.filter((s) => s.startedAt >= day && s.startedAt < end)
}

export const totalMinutes = (sessions: Session[]) => sessions.reduce((sum, s) => sum + s.focusMinutes, 0)

export function sessionsIn(sessions: Session[], days: number[]): Session[] {
  if (days.length === 0) return []
  const start = days[0]
  const end = addDays(days[days.length - 1], 1)
  return sessions.filter((s) => s.startedAt >= start && s.startedAt < end)
}

// Consecutive days with a session, ending today, or yesterday if nothing yet today
// (so the streak doesn't look broken first thing in the morning).
export function streak(sessions: Session[], now: number): number {
  const studied = new Set(sessions.map((s) => startOfDay(s.startedAt)))
  let day = startOfDay(now)
  if (!studied.has(day)) day = addDays(day, -1)
  let count = 0
  while (studied.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}

// "+40 min vs last week", "−15 min vs last month", "Same as last week"
export function compareText(current: number, previous: number, period: Period): string {
  const diff = current - previous
  if (diff === 0) return `Same as last ${period}`
  return `${diff > 0 ? '+' : '−'}${formatMinutes(Math.abs(diff))} vs last ${period}`
}

// "Mon 14 Dec"
export const dayLabel = (day: number) =>
  new Date(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
