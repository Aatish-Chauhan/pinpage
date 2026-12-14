import type { JSONContent } from '@tiptap/react'
import { Dexie, type EntityTable } from 'dexie'

export type Subject = { id: number; name: string }

export type Chapter = {
  id: number
  subjectId: number
  name: string
  status: 'left' | 'in_progress' | 'done'
}

export type DocumentRow = {
  id: number
  fingerprint: string // SHA-256 of the file bytes, hex
  name: string
  fileBlob: Blob
  pageCount: number
  lastPage: number
  openedAt: number // ms timestamp; used to reopen the most recent document
  subjectId?: number
}

export type Note = {
  id: number
  documentId: number
  content: JSONContent // TipTap document JSON
  updatedAt: number
}

export type Snip = {
  id: number
  docId: string // fingerprint
  page: number
  rect: { x: number; y: number; w: number; h: number } // fractions of the page, 0–1
  imageBlob: Blob
  createdAt: number
}

export type Session = {
  id: number
  subjectId: number
  chapterId?: number
  startedAt: number
  endedAt: number
  focusMinutes: number
  breakTaken: boolean
}

export type QuizAttempt = {
  id: number
  docId: string // fingerprint of the PDF that was open
  subjectId?: number
  chapterId?: number
  source: 'pdf' | 'notes'
  pageFrom?: number
  pageTo?: number
  total: number
  correct: number
  createdAt: number
  cards: { question: string; page: number | null; gotIt: boolean }[] // not indexed
}

export const db = new Dexie('ryze-study') as Dexie & {
  subjects: EntityTable<Subject, 'id'>
  chapters: EntityTable<Chapter, 'id'>
  documents: EntityTable<DocumentRow, 'id'>
  notes: EntityTable<Note, 'id'>
  snips: EntityTable<Snip, 'id'>
  sessions: EntityTable<Session, 'id'>
  quizAttempts: EntityTable<QuizAttempt, 'id'>
}

// Only indexed fields are listed; blobs and JSON are stored but not indexed.
db.version(1).stores({
  subjects: '++id, name',
  chapters: '++id, subjectId',
  documents: '++id, &fingerprint, openedAt',
  notes: '++id, documentId',
  snips: '++id, docId, [docId+page]',
  sessions: '++id, subjectId, startedAt',
})

// v2: add quizAttempts. Never edit an old version block; add a new one with the full list.
db.version(2).stores({
  subjects: '++id, name',
  chapters: '++id, subjectId',
  documents: '++id, &fingerprint, openedAt',
  notes: '++id, documentId',
  snips: '++id, docId, [docId+page]',
  sessions: '++id, subjectId, startedAt',
  quizAttempts: '++id, docId, subjectId, chapterId, createdAt',
})
