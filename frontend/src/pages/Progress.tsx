import { useLiveQuery } from 'dexie-react-hooks'
import { ActivityCard } from '../components/progress/ActivityCard'
import { AddSubject } from '../components/progress/AddSubject'
import { SessionHistory } from '../components/progress/SessionHistory'
import { SubjectChapters } from '../components/progress/SubjectChapters'
import { db } from '../db'
import { DEFAULT_SUBJECT } from '../lib/sessions'
import { subjectStats } from '../lib/subjectStats'

export function Progress() {
  // useLiveQuery re-runs these whenever the tables change (a session ends, a chapter is added).
  const subjects = useLiveQuery(() => db.subjects.orderBy('name').toArray(), [])
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), [])
  const chapters = useLiveQuery(() => db.chapters.toArray(), [])
  const attempts = useLiveQuery(() => db.quizAttempts.toArray(), [])

  if (!subjects || !sessions || !chapters || !attempts) return null // first load from IndexedDB, a few ms

  const chaptersOf = (subjectId: number) => chapters.filter((c) => c.subjectId === subjectId)
  const sessionsOf = (subjectId: number) => sessions.filter((x) => x.subjectId === subjectId)
  const generalId = subjects.find((s) => s.name === DEFAULT_SUBJECT)?.id
  // Quizzes saved before they were filed under "General" have no subject; count them there.
  const attemptsOf = (subjectId: number) =>
    attempts.filter((a) => a.subjectId === subjectId || (a.subjectId === undefined && subjectId === generalId))
  // "General" is where unlabelled sessions and quizzes go; only show its card once it has something.
  const shownSubjects = subjects.filter(
    (s) =>
      s.name !== DEFAULT_SUBJECT ||
      sessionsOf(s.id).length > 0 ||
      chaptersOf(s.id).length > 0 ||
      attemptsOf(s.id).length > 0,
  )
  const now = Date.now()

  // Stable gutter: the page doesn't shift sideways when a scrollbar appears.
  return (
    <div className="progress-page h-full overflow-auto [scrollbar-gutter:stable]">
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
            <ActivityCard subjects={subjects} sessions={sessions} />
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl text-ink">Subjects</h2>
                <AddSubject />
              </div>
              <div className="grid gap-3 md:grid-cols-2 min-[1100px]:grid-cols-3">
                {shownSubjects.map((s) => (
                  <SubjectChapters
                    key={s.id}
                    subject={s}
                    chapters={chaptersOf(s.id)}
                    stats={subjectStats(sessionsOf(s.id), attemptsOf(s.id), now)}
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
