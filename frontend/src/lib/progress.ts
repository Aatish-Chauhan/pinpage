import { db, type Chapter } from '../db'
import { cleanSubjectName, findSubjectByName } from './sessions'

// Same name as an existing subject (any case/spacing) → reuse it, don't duplicate.
export async function addSubject(name: string): Promise<void> {
  const clean = cleanSubjectName(name)
  if (!clean) return
  const existing = await findSubjectByName(clean)
  if (!existing) await db.subjects.add({ name: clean })
}

export async function addChapter(subjectId: number, name: string): Promise<void> {
  const clean = name.trim()
  if (clean) await db.chapters.add({ subjectId, name: clean, status: 'left' })
}

export async function deleteChapter(id: number): Promise<void> {
  await db.chapters.delete(id)
}

// Only subjects without study sessions can go (sessions would lose their subject). Its chapters go too.
export async function deleteSubject(id: number): Promise<void> {
  await db.transaction('rw', db.subjects, db.chapters, db.sessions, async () => {
    if ((await db.sessions.where('subjectId').equals(id).count()) > 0) {
      throw new Error('Subject has study sessions')
    }
    await db.chapters.where('subjectId').equals(id).delete()
    await db.subjects.delete(id)
  })
}

// Chapters are a simple checklist: done or not. Old 'in_progress' rows show as not done.
export async function toggleChapterDone(chapter: Chapter): Promise<void> {
  await db.chapters.update(chapter.id, { status: chapter.status === 'done' ? 'left' : 'done' })
}

// 25 → "25 min", 85 → "1 h 25 min"
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
