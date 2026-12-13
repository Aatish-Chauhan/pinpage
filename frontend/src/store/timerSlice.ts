import type { StateCreator } from 'zustand'

export type TimerStatus = 'idle' | 'running' | 'paused' | 'break'

export const BREAK_MS = 60_000
const MIN_FOCUS = 1
const MAX_FOCUS = 120

// What the ticker needs to save a sessions row when focus time ends.
export type FinishedFocus = {
  startedAt: number
  endedAt: number
  focusMinutes: number
  subject: string
}

export type TimerSlice = {
  timerStatus: TimerStatus
  focusMinutes: number
  remainingMs: number
  // While counting down we store the end time, not a decreasing counter,
  // so the timer stays correct when the tab is in the background.
  endsAt: number | null
  focusStartedAt: number | null
  subject: string
  lastSessionId: number | null // sessions row of the focus block that just ended
  setSubject: (subject: string) => void
  setFocusMinutes: (minutes: number) => void
  startTimer: () => void
  pauseTimer: () => void
  resetTimer: () => void
  endBreak: () => void
  setLastSessionId: (id: number | null) => void
  tick: (now: number) => FinishedFocus | null
}

const seconds = (ms: number) => Math.ceil(ms / 1000)

export const createTimerSlice: StateCreator<TimerSlice> = (set, get) => {
  const idle = () => ({
    timerStatus: 'idle' as const,
    remainingMs: get().focusMinutes * 60_000,
    endsAt: null,
    focusStartedAt: null,
  })

  return {
    timerStatus: 'idle',
    focusMinutes: 25,
    remainingMs: 25 * 60_000,
    endsAt: null,
    focusStartedAt: null,
    subject: '',
    lastSessionId: null,

    setSubject: (subject) => set({ subject }),
    setFocusMinutes: (minutes) => {
      if (get().timerStatus !== 'idle' || !Number.isFinite(minutes)) return
      const m = Math.min(Math.max(Math.round(minutes), MIN_FOCUS), MAX_FOCUS)
      set({ focusMinutes: m, remainingMs: m * 60_000 })
    },
    startTimer: () => {
      const { timerStatus, focusMinutes, remainingMs } = get()
      const now = Date.now()
      if (timerStatus === 'idle') {
        set({ timerStatus: 'running', focusStartedAt: now, endsAt: now + focusMinutes * 60_000 })
      } else if (timerStatus === 'paused') {
        set({ timerStatus: 'running', endsAt: now + remainingMs })
      }
    },
    pauseTimer: () => {
      const { timerStatus, endsAt } = get()
      if (timerStatus !== 'running' || endsAt === null) return
      set({ timerStatus: 'paused', remainingMs: Math.max(endsAt - Date.now(), 0), endsAt: null })
    },
    resetTimer: () => set(idle()),
    endBreak: () => set({ ...idle(), lastSessionId: null }),
    setLastSessionId: (id) => set({ lastSessionId: id }),

    tick: (now) => {
      const s = get()
      if (s.endsAt === null) return null
      const remaining = Math.max(s.endsAt - now, 0)

      if (s.timerStatus === 'running' && remaining === 0) {
        set({ timerStatus: 'break', endsAt: now + BREAK_MS, remainingMs: BREAK_MS, lastSessionId: null })
        return {
          startedAt: s.focusStartedAt ?? s.endsAt - s.focusMinutes * 60_000,
          endedAt: now,
          focusMinutes: s.focusMinutes,
          subject: s.subject,
        }
      }
      if (remaining === 0) {
        set({ remainingMs: 0, endsAt: null }) // break countdown finished
      } else if (seconds(remaining) !== seconds(s.remainingMs)) {
        set({ remainingMs: remaining }) // only re-render when the shown second changes
      }
      return null
    },
  }
}
