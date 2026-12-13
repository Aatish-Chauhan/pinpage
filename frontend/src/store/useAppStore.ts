import { create } from 'zustand'

type AppState = {
  currentDoc: string | null // SHA-256 fingerprint of the open PDF
  currentPage: number
  pageCount: number
  setCurrentPage: (n: number) => void
  setPageCount: (n: number) => void
  setCurrentDoc: (fingerprint: string | null) => void
  jumpToPage: (n: number) => void
}

export const useAppStore = create<AppState>()((set, get) => ({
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
}))
