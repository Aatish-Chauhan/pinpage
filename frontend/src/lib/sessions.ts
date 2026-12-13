import { db } from '../db'
import type { FinishedFocus } from '../store/timerSlice'

export const DEFAULT_SUBJECT = 'General' // used when the timer has no subject

// Subjects are free text for now; find or create the subjects row by name.
async function subjectIdFor(name: string): Promise<number> {
  const clean = name.trim() || DEFAULT_SUBJECT
  const existing = await db.subjects.where('name').equals(clean).first()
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
