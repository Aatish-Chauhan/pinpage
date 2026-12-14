import { db } from '../db'
import type { QuizSession } from '../store/useAppStore'
import { useAppStore } from '../store/useAppStore'
import { cleanSubjectName, findSubjectByName } from './sessions'

export type CardResult = { question: string; page: number | null; gotIt: boolean }

// Saves one finished quiz. The subject is the timer's current subject, if it already exists
// (we don't create subjects from a quiz). Cards from the student's own notes may have page: null.
export async function saveQuizAttempt(session: QuizSession, cards: CardResult[]): Promise<void> {
  const subjectName = cleanSubjectName(useAppStore.getState().subject)
  const subject = subjectName ? await findSubjectByName(subjectName) : undefined
  await db.quizAttempts.add({
    docId: session.docId,
    subjectId: subject?.id,
    source: session.from.source,
    pageFrom: session.from.source === 'pdf' ? session.from.pageFrom : undefined,
    pageTo: session.from.source === 'pdf' ? session.from.pageTo : undefined,
    total: cards.length,
    correct: cards.filter((c) => c.gotIt).length,
    createdAt: Date.now(),
    cards,
  })
}
