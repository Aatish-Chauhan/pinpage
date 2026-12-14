import { useEffect, useState } from 'react'
import type { Session, Subject } from '../../db'
import {
  compareText, dayLabel, loadPeriod, periodDays, savePeriod, sessionsIn, sessionsOn, startOfDay, streak,
  totalMinutes, type Period,
} from '../../lib/activity'
import { formatMinutes } from '../../lib/progress'
import { DayDetail } from './DayDetail'

type Props = { subjects: Subject[]; sessions: Session[] }

const toggleClass = 'h-8 rounded-md border px-3 text-sm'

// Focus minutes per day for this week or month, quick stats, and a click-a-day detail panel.
export function ActivityCard({ subjects, sessions }: Props) {
  const [period, setPeriod] = useState<Period>(loadPeriod)
  const [selected, setSelected] = useState<number | null>(null) // a day (local midnight)
  // The last day shown stays rendered while the panel slides closed.
  const [shownDay, setShownDay] = useState<number | null>(null)
  const open = selected !== null

  const select = (day: number) => {
    if (selected === day) return setSelected(null)
    setSelected(day)
    setShownDay(day)
  }

  useEffect(() => {
    if (selected === null) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selected])

  const now = Date.now()
  const today = startOfDay(now)
  const days = periodDays(period, now)
  const minutes = days.map((d) => totalMinutes(sessionsOn(sessions, d)))
  const max = Math.max(1, ...minutes) // tallest bar = 100%
  const current = sessionsIn(sessions, days)
  const previous = sessionsIn(sessions, periodDays(period, now, 1))
  const streakDays = streak(sessions, now)

  const choose = (p: Period) => {
    setPeriod(p)
    savePeriod(p)
    setSelected(null)
  }

  return (
    <section className="flex flex-col gap-4 rounded-md border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl text-ink">{period === 'week' ? 'This week' : 'This month'}</h2>
        <div className="flex gap-2" role="group" aria-label="Period">
          {(['week', 'month'] as const).map((p) => (
            <button key={p} onClick={() => choose(p)} aria-pressed={period === p}
              className={`${toggleClass} ${period === p ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink'}`}>
              {p === 'week' ? 'Week' : 'Month'}
            </button>
          ))}
        </div>
      </div>

      {/* Bars on the left, stats beside them on wide screens (below on narrow ones). */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className={`flex h-20 items-end ${period === 'week' ? 'gap-3' : 'gap-1'}`}>
            {days.map((day, i) => {
              const m = minutes[i]
              const colour = day === today ? 'bg-accent' : 'bg-muted'
              return (
                <button key={day} onClick={() => select(day)}
                  aria-label={`${dayLabel(day)}, ${formatMinutes(m)}`} aria-pressed={selected === day}
                  className={`flex h-full min-w-0 flex-1 items-end rounded-md ${selected === day ? 'outline outline-accent' : ''}`}>
                  <span className={`w-full rounded-md ${m > 0 ? colour : 'bg-line'}`}
                    style={{ height: m > 0 ? `${(m / max) * 100}%` : '2px' }} />
                </button>
              )
            })}
          </div>
          <div className={`flex text-xs text-muted ${period === 'week' ? 'gap-3' : 'gap-1'}`}>
            {days.map((day) => {
              const d = new Date(day)
              const show = period === 'week' || d.getDate() === 1 || d.getDate() % 5 === 0
              const text = period === 'week' ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : String(d.getDate())
              return (
                <span key={day} className={`min-w-0 flex-1 text-center ${day === today ? 'text-accent' : ''}`}>
                  {show ? text : ''}
                </span>
              )
            })}
          </div>
        </div>

        <dl className="grid shrink-0 grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4 lg:w-72 lg:grid-cols-2 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <Stat label="Focus time" value={formatMinutes(totalMinutes(current))} />
          <Stat label="Sessions" value={String(current.length)} />
          <Stat label={`vs last ${period}`} value={compareText(totalMinutes(current), totalMinutes(previous))} />
          <Stat label="Streak" value={streakDays > 0 ? `${streakDays} day${streakDays === 1 ? '' : 's'}` : 'Start one today'} />
        </dl>
      </div>

      {/* Slides open/closed by animating the grid row from 0fr to 1fr (works for any content height). */}
      <div
        aria-hidden={!open}
        className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : '-mt-4 grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          {shownDay !== null && (
            <DayDetail day={shownDay} sessions={sessionsOn(sessions, shownDay)} subjects={subjects} />
          )}
        </div>
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-2 truncate text-ink tabular-nums">{value}</dd>
    </div>
  )
}
