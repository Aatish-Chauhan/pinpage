import { db } from '../db'
import type { QuizSession } from '../store/useAppStore'
import { useAppStore } from '../store/useAppStore'
import { subjectIdFor } from './sessions'

export type CardResult = { question: string; page: number | null; gotIt: boolean }

// Saves one finished quiz under the timer's subject, like a focus session: created if new,
// "General" if none is set. Cards from the student's own notes may have page: null.
export async function saveQuizAttempt(session: QuizSession, cards: CardResult[]): Promise<void> {
  await db.quizAttempts.add({
    docId: session.docId,
    subjectId: await subjectIdFor(useAppStore.getState().subject),
    source: session.from.source,
    pageFrom: session.from.source === 'pdf' ? session.from.pageFrom : undefined,
    pageTo: session.from.source === 'pdf' ? session.from.pageTo : undefined,
    total: cards.length,
    correct: cards.filter((c) => c.gotIt).length,
    createdAt: Date.now(),
    cards,
  })
}
