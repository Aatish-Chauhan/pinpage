import { formatMinutes } from '../../lib/progress'
import { passed, type SubjectStats } from '../../lib/subjectStats'

type Props = { stats: SubjectStats; chaptersDone: number; chaptersTotal: number }

// Three equal tiles: study time, quizzes, chapters. Same size and weight, so each reads at a glance.
export function SubjectStatsView({ stats, chaptersDone, chaptersTotal }: Props) {
  const latest = stats.lastScores[stats.lastScores.length - 1]

  return (
    <div className="grid grid-cols-3 divide-x divide-line rounded-md border border-line">
      <Tile label="Study" empty={stats.sessionCount === 0 ? 'No sessions yet' : null}
        value={formatMinutes(stats.weekMinutes)} qualifier="this week"
        detail={`${formatMinutes(stats.allMinutes)} total · ${stats.sessionCount} session${stats.sessionCount === 1 ? '' : 's'}`} />
      <Tile label="Quizzes" empty={stats.quizAverage === null || !latest ? 'No quizzes yet' : null}
        value={`${Math.round((stats.quizAverage ?? 0) * 100)}%`} qualifier="avg"
        valueClass={latest && passed(latest) ? 'text-sage' : 'text-accent'}
        detail={latest ? `latest ${latest.correct}/${latest.total} · ${stats.quizCount} quiz${stats.quizCount === 1 ? '' : 'zes'}` : ''} />
      <Tile label="Chapters" empty={chaptersTotal === 0 ? 'None added yet' : null}
        value={`${chaptersDone}/${chaptersTotal}`} qualifier="done"
        detail={chaptersDone === chaptersTotal ? 'all done' : `${chaptersTotal - chaptersDone} left`} />
    </div>
  )
}

type TileProps = {
  label: string
  value: string
  qualifier: string // says what the big number means, right next to it
  detail: string
  empty: string | null
  valueClass?: string
}

function Tile({ label, value, qualifier, detail, empty, valueClass = 'text-ink' }: TileProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 p-3">
      <p className="text-xs text-muted">{label}</p>
      {empty ? (
        <>
          <p className="text-xl text-muted">—</p>
          <p className="text-xs text-muted">{empty}</p>
        </>
      ) : (
        <>
          <p className="truncate">
            <span className={`text-xl tabular-nums ${valueClass}`}>{value}</span>
            <span className="text-xs text-muted"> {qualifier}</span>
          </p>
          <p className="text-xs text-muted">{detail}</p>
        </>
      )}
    </div>
  )
}
