import type { Session, Subject } from '../../db'
import { formatMinutes } from '../../lib/progress'

type Props = { subjects: Subject[]; sessions: Session[] } // sessions: newest first

const when = (t: number) =>
  new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function SessionHistory({ subjects, sessions }: Props) {
  const nameOf = (id: number) => subjects.find((s) => s.id === id)?.name ?? 'Unknown'

  return (
    <details className="rounded-md border border-line bg-panel p-4">
      <summary className="cursor-pointer font-serif text-xl text-ink">Session history</summary>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="py-2 font-normal">When</th>
            <th className="py-2 font-normal">Subject</th>
            <th className="py-2 text-right font-normal">Focus</th>
            <th className="py-2 text-right font-normal">Break</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id} className="border-t border-line">
              <td className="py-2 pr-3 whitespace-nowrap text-muted tabular-nums">{when(s.startedAt)}</td>
              <td className="max-w-0 truncate py-2 pr-3 text-ink">{nameOf(s.subjectId)}</td>
              <td className="py-2 text-right whitespace-nowrap text-ink tabular-nums">{formatMinutes(s.focusMinutes)}</td>
              <td className={`py-2 text-right ${s.breakTaken ? 'text-sage' : 'text-muted'}`}>
                {s.breakTaken ? 'Taken' : 'Skipped'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
