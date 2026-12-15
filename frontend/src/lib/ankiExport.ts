import type { QuizQuestion } from '../api/types'
import { db } from '../db'
import { baseName, downloadText } from './download'

// One field, safe for Anki's tab-separated import: no tabs/newlines, quotes doubled inside quotes.
const field = (text: string) => `"${text.replace(/[\t\r\n]+/g, ' ').replace(/"/g, '""').trim()}"`

// Anki Desktop "File → Import" text format: the header lines tell Anki how to read the rest.
// Front = question, Back = answer (+ the PDF page, when there is one).
export function toAnkiText(questions: QuizQuestion[]): string {
  const header = ['#separator:tab', '#html:false', '#columns:Front\tBack']
  const rows = questions.map((q) => {
    const back = q.page !== null ? `${q.answer} (p.${q.page})` : q.answer
    return `${field(q.question)}\t${field(back)}`
  })
  return [...header, ...rows].join('\n') + '\n'
}

// Downloads the cards as a .txt file named after the PDF, e.g. "Biology ch3 flashcards.txt".
export async function downloadAnkiFile(questions: QuizQuestion[], docId: string): Promise<void> {
  const doc = await db.documents.where('fingerprint').equals(docId).first()
  downloadText(`${baseName(doc?.name, 'quiz')} flashcards.txt`, toAnkiText(questions))
}
