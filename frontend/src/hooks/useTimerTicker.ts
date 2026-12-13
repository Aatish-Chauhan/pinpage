import { useEffect } from 'react'
import { saveSession } from '../lib/sessions'
import { useAppStore } from '../store/useAppStore'

const TICK_MS = 250

// Mount once (in App) so the timer keeps running on every route.
export function useTimerTicker() {
  useEffect(() => {
    const id = setInterval(() => {
      const finished = useAppStore.getState().tick(Date.now())
      if (!finished) return
      saveSession(finished)
        .then((sessionId) => useAppStore.getState().setLastSessionId(sessionId))
        .catch((err) => console.error('Could not save session', err))
    }, TICK_MS)
    return () => clearInterval(id)
  }, [])
}
