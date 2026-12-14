import { useLiveQuery } from 'dexie-react-hooks'
import { ActivityCard } from '../components/progress/ActivityCard'
import { AddSubject } from '../components/progress/AddSubject'
import { SessionHistory } from '../components/progress/SessionHistory'
import { SubjectChapters } from '../components/progress/SubjectChapters'
import { TimePerSubject } from '../components/progress/TimePerSubject'
import { db } from '../db'
import { DEFAULT_SUBJECT } from '../lib/sessions'

export function Progress() {
  // useLiveQuery re-runs these whenever the tables change (a session ends, a chapter is added).
  const subjects = useLiveQuery(() => db.subjects.orderBy('name').toArray(), [])
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), [])
  const chapters = useLiveQuery(() => db.chapters.toArray(), [])

  if (!subjects || !sessions || !chapters) return null // first load from IndexedDB, a few ms

  const chaptersOf = (subjectId: number) => chapters.filter((c) => c.subjectId === subjectId)
  // "General" is where unlabelled timer sessions go; only show its card once it has chapters.
  const chapterSubjects = subjects.filter((s) => s.name !== DEFAULT_SUBJECT || chaptersOf(s.id).length > 0)

  // Stable gutter: the page doesn't shift sideways when a scrollbar appears.
  return (
    <div className="h-full overflow-auto [scrollbar-gutter:stable]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
        <h1 className="font-serif text-2xl text-ink">Progress</h1>

        {sessions.length === 0 && subjects.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-md border border-line bg-panel p-6 text-center text-muted">
            <p>Start a focus timer to see your progress here.</p>
            <p className="text-sm">Or plan ahead: add a subject, then its chapters.</p>
            <AddSubject />
          </div>
        ) : (
          <>
            {/* side by side from ~1100px, stacked below */}
            <div className="grid items-start gap-6 min-[1100px]:grid-cols-2">
              <ActivityCard subjects={subjects} sessions={sessions} />
              <TimePerSubject subjects={subjects} sessions={sessions} />
            </div>
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl text-ink">Chapters</h2>
                <AddSubject />
              </div>
              <div className="grid gap-3 md:grid-cols-2 min-[1100px]:grid-cols-3">
                {chapterSubjects.map((s) => (
                  <SubjectChapters
                    key={s.id}
                    subject={s}
                    chapters={chaptersOf(s.id)}
                    hasSessions={sessions.some((x) => x.subjectId === s.id)}
                  />
                ))}
              </div>
            </section>
            <SessionHistory subjects={subjects} sessions={sessions.slice(0, 20)} />
          </>
        )}
      </div>
    </div>
  )
}
