import type { JSONContent } from '@tiptap/react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { QuizQuestion } from '../api/types'
import { create } from 'zustand'
import { createTimerSlice, type TimerSlice } from './timerSlice'

type DocState = {
  currentDoc: string | null // SHA-256 fingerprint of the open PDF
  currentPage: number
  pageCount: number
  setCurrentPage: (n: number) => void
  setPageCount: (n: number) => void
  setCurrentDoc: (fingerprint: string | null) => void
  jumpToPage: (n: number) => void
  // Ask the PDF pane to open a PDF stored on this device (e.g. after importing its notes).
  openDocRequest: string | null
  requestOpenDoc: (fingerprint: string | null) => void
  // Bridge from anywhere (PDF pane, AI) to the notes editor, which appends these at the end.
  notesInsertQueue: JSONContent[]
  insertIntoNotes: (node: JSONContent) => void
  takeNotesInserts: () => JSONContent[]
  // The loaded pdf.js document, so either pane can read page text (Summarise, Quiz).
  pdfDoc: PDFDocumentProxy | null
  setPdfDoc: (pdf: PDFDocumentProxy | null) => void
  // An open quiz; the overlay in App shows it and saves the attempt when it ends.
  quizSession: QuizSession | null
  startQuiz: (questions: QuizQuestion[], docId: string, from: QuizFrom) => void
  closeQuiz: () => void
}

// Where the questions came from, kept so the finished attempt can be saved.
export type QuizFrom = { source: 'pdf'; pageFrom: number; pageTo: number } | { source: 'notes' }
export type QuizSession = { id: number; docId: string; questions: QuizQuestion[]; from: QuizFrom }

type AppState = DocState & TimerSlice

export const useAppStore = create<AppState>()((set, get, api) => ({
  currentDoc: null,
  currentPage: 1,
  pageCount: 0,
  setCurrentPage: (n) => set({ currentPage: n }),
  setPageCount: (n) => set({ pageCount: n }),
  setCurrentDoc: (fingerprint) => set({ currentDoc: fingerprint }),
  jumpToPage: (n) => {
    const { pageCount } = get()
    if (pageCount < 1) return
    set({ currentPage: Math.min(Math.max(Math.round(n), 1), pageCount) })
  },
  openDocRequest: null,
  requestOpenDoc: (fingerprint) => set({ openDocRequest: fingerprint }),
  notesInsertQueue: [],
  insertIntoNotes: (node) => set((s) => ({ notesInsertQueue: [...s.notesInsertQueue, node] })),
  takeNotesInserts: () => {
    const nodes = get().notesInsertQueue
    set({ notesInsertQueue: [] })
    return nodes
  },
  pdfDoc: null,
  setPdfDoc: (pdf) => set({ pdfDoc: pdf }),
  quizSession: null,
  startQuiz: (questions, docId, from) => set({ quizSession: { id: Date.now(), docId, questions, from } }),
  closeQuiz: () => set({ quizSession: null }),
  // Timer state lives in the same store so it survives route changes.
  ...createTimerSlice(set, get, api),
}))
