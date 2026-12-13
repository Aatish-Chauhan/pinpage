import type { Session, Subject } from '../../db'
import { formatMinutes, startOfToday } from '../../lib/progress'

type Props = { subjects: Subject[]; sessions: Session[] }

export function TimePerSubject({ subjects, sessions }: Props) {
  const today = startOfToday()

  const rows = subjects
    .map((subject) => {
      const mine = sessions.filter((s) => s.subjectId === subject.id)
      return {
        subject,
        all: mine.reduce((sum, s) => sum + s.focusMinutes, 0),
        today: mine.filter((s) => s.startedAt >= today).reduce((sum, s) => sum + s.focusMinutes, 0),
      }
    })
    .filter((r) => r.all > 0)
    .sort((a, b) => b.all - a.all)
  const max = Math.max(1, ...rows.map((r) => r.all)) // longest bar = 100%

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <h2 className="font-serif text-xl text-ink">Time per subject</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.subject.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-ink">{r.subject.name}</span>
              <span className="shrink-0 text-muted tabular-nums">
                {formatMinutes(r.all)}
                {r.today > 0 && ` · ${formatMinutes(r.today)} today`}
              </span>
            </div>
            <div className="h-2 rounded-md bg-raised">
              <div className="h-2 rounded-md bg-accent" style={{ width: `${(r.all / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
