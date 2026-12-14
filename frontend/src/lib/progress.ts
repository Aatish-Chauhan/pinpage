import { db, type Chapter } from '../db'
import { cleanSubjectName, findSubjectByName } from './sessions'

export type ChapterStatus = Chapter['status']

const NEXT_STATUS: Record<ChapterStatus, ChapterStatus> = { left: 'in_progress', in_progress: 'done', done: 'left' }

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

// Click cycles left → in progress → done → left.
export async function cycleChapterStatus(chapter: Chapter): Promise<void> {
  await db.chapters.update(chapter.id, { status: NEXT_STATUS[chapter.status] })
}

export function startOfToday(): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

// 25 → "25 min", 85 → "1 h 25 min"
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
