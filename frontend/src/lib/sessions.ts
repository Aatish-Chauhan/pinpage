import { db, type Subject } from '../db'
import type { FinishedFocus } from '../store/timerSlice'
import { useAppStore } from '../store/useAppStore'

export const DEFAULT_SUBJECT = 'General' // used when the timer has no subject

// "  operating   Systems " → "operating Systems" (what we store for a new subject)
export function cleanSubjectName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

// Case- and space-insensitive lookup, so "os" finds "OS". The table is tiny, so a scan is fine.
export async function findSubjectByName(name: string): Promise<Subject | undefined> {
  const key = cleanSubjectName(name).toLowerCase()
  return db.subjects.filter((s) => cleanSubjectName(s.name).toLowerCase() === key).first()
}

// Subjects are free text for now; find or create the subjects row by name ("General" if empty).
export async function subjectIdFor(name: string): Promise<number> {
  const clean = cleanSubjectName(name) || DEFAULT_SUBJECT
  const existing = await findSubjectByName(clean)
  return existing?.id ?? db.subjects.add({ name: clean })
}

export async function saveSession(focus: FinishedFocus): Promise<number> {
  return db.sessions.add({
    subjectId: await subjectIdFor(focus.subject),
    startedAt: focus.startedAt,
    endedAt: focus.endedAt,
    focusMinutes: focus.focusMinutes,
    breakTaken: false, // set to true if the student finishes the break
  })
}

export async function markBreakTaken(sessionId: number): Promise<void> {
  await db.sessions.update(sessionId, { breakTaken: true })
}

// "Finish now": end the focus block early and save the whole minutes focused so far.
// Returns false (nothing saved) if less than one full minute was focused.
export async function finishFocusNow(): Promise<boolean> {
  const finished = useAppStore.getState().finishNow(Date.now())
  if (!finished) return false
  await saveSession(finished)
  return true
}
