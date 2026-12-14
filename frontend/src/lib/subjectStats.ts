import type { QuizAttempt, Session } from '../db'
import { addDays, periodDays, startOfDay, totalMinutes } from './activity'

export const PASS = 0.6 // a quiz score at or above this counts as "got it"

export type Score = { correct: number; total: number }

export type SubjectStats = {
  weekMinutes: number
  allMinutes: number
  sessionCount: number
  quizCount: number
  quizAverage: number | null // 0–1, null when there are no quizzes
  lastScores: Score[] // up to 3, oldest → newest
  lastStudied: number | null // latest session or quiz
  needsReview: boolean // latest quiz under PASS
}

const ratio = (s: Score) => (s.total > 0 ? s.correct / s.total : 0)

// Pure: everything a subject card shows, from that subject's sessions and quiz attempts.
export function subjectStats(sessions: Session[], attempts: QuizAttempt[], now: number): SubjectStats {
  const week = periodDays('week', now)
  const weekStart = week[0]
  const weekEnd = addDays(week[6], 1)
  const quizzes = [...attempts].sort((a, b) => a.createdAt - b.createdAt)
  const latest = quizzes[quizzes.length - 1]
  const times = [...sessions.map((s) => s.endedAt), ...quizzes.map((q) => q.createdAt)]

  return {
    weekMinutes: totalMinutes(sessions.filter((s) => s.startedAt >= weekStart && s.startedAt < weekEnd)),
    allMinutes: totalMinutes(sessions),
    sessionCount: sessions.length,
    quizCount: quizzes.length,
    quizAverage: quizzes.length > 0 ? quizzes.reduce((sum, q) => sum + ratio(q), 0) / quizzes.length : null,
    lastScores: quizzes.slice(-3).map((q) => ({ correct: q.correct, total: q.total })),
    lastStudied: times.length > 0 ? Math.max(...times) : null,
    needsReview: latest !== undefined && ratio(latest) < PASS,
  }
}

export const passed = (s: Score) => ratio(s) >= PASS

// "today", "yesterday", "3 days ago"
export function daysAgo(t: number, now: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(t)) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}
