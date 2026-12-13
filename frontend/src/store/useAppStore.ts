import type { JSONContent } from '@tiptap/react'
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
  // Bridge from anywhere (PDF pane, AI) to the notes editor, which appends these at the end.
  notesInsertQueue: JSONContent[]
  insertIntoNotes: (node: JSONContent) => void
  takeNotesInserts: () => JSONContent[]
}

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
  notesInsertQueue: [],
  insertIntoNotes: (node) => set((s) => ({ notesInsertQueue: [...s.notesInsertQueue, node] })),
  takeNotesInserts: () => {
    const nodes = get().notesInsertQueue
    set({ notesInsertQueue: [] })
    return nodes
  },
  // Timer state lives in the same store so it survives route changes.
  ...createTimerSlice(set, get, api),
}))
