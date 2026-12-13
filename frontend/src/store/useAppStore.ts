import { create } from 'zustand'

type AppState = {
  currentPage: number
  pageCount: number
  setCurrentPage: (n: number) => void
  setPageCount: (n: number) => void
  jumpToPage: (n: number) => void
}

export const useAppStore = create<AppState>()((set, get) => ({
  currentPage: 1,
  pageCount: 0,
  setCurrentPage: (n) => set({ currentPage: n }),
  setPageCount: (n) => set({ pageCount: n }),
  jumpToPage: (n) => {
    const { pageCount } = get()
    if (pageCount < 1) return
    set({ currentPage: Math.min(Math.max(Math.round(n), 1), pageCount) })
  },
}))
