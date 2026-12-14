import type { Session, Subject } from '../../db'
import { dayLabel, totalMinutes } from '../../lib/activity'
import { formatMinutes } from '../../lib/progress'

type Props = { day: number; sessions: Session[]; subjects: Subject[] }

const time = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

// The sessions of one clicked day, under the activity bars.
export function DayDetail({ day, sessions, subjects }: Props) {
  const nameOf = (id: number) => subjects.find((s) => s.id === id)?.name ?? 'Unknown'
  const breaks = sessions.filter((s) => s.breakTaken).length

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-raised p-4 text-sm" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-ink">{dayLabel(day)}</h3>
        <span className="text-muted tabular-nums">
          {formatMinutes(totalMinutes(sessions))}
          {sessions.length > 0 && ` · breaks taken ${breaks} of ${sessions.length}`}
        </span>
      </div>
      {sessions.length === 0 ? (
        <p className="text-muted">No focus sessions this day.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...sessions].sort((a, b) => a.startedAt - b.startedAt).map((s) => (
            <li key={s.id} className="flex items-baseline gap-3">
              <span className="w-16 shrink-0 text-muted tabular-nums">{time(s.startedAt)}</span>
              <span className="min-w-0 flex-1 truncate text-ink">{nameOf(s.subjectId)}</span>
              <span className="shrink-0 text-ink tabular-nums">{formatMinutes(s.focusMinutes)}</span>
              <span className={`w-16 shrink-0 text-right ${s.breakTaken ? 'text-sage' : 'text-muted'}`}>
                {s.breakTaken ? 'Break' : 'No break'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
