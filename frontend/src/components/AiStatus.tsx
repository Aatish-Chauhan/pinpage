import { useEffect, useRef, useState } from 'react'
import { health, isApiError, IS_FAKE_API } from '../api/client'

type Status = 'checking' | 'ready' | 'offline'

const CHECK_EVERY_MS = 60_000
const TOOLTIP = 'Summaries and quizzes use the AI. Your notes are saved on this device either way.'

// Small dot + label in the top bar. Pings /api/health on load, every 60 s while the tab is
// visible, and when the window gets focus again; never while the tab is hidden.
export function AiStatus() {
  const [status, setStatus] = useState<Status>('checking')
  const checking = useRef(false) // don't stack requests if the backend is slow

  useEffect(() => {
    if (IS_FAKE_API) return
    let alive = true
    const check = async () => {
      if (document.hidden || checking.current) return
      checking.current = true
      const res = await health()
      checking.current = false
      if (alive) setStatus(!isApiError(res) && res.ok ? 'ready' : 'offline')
    }
    const onVisible = () => {
      if (!document.hidden) check()
    }

    check()
    const id = window.setInterval(check, CHECK_EVERY_MS)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      window.clearInterval(id)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const { label, dot, text } = IS_FAKE_API
    ? { label: 'AI · demo data', dot: 'bg-accent', text: 'text-muted' }
    : status === 'ready'
      ? { label: 'AI ready', dot: 'bg-sage', text: 'text-sage' }
      : status === 'offline'
        ? { label: 'AI offline', dot: 'bg-muted', text: 'text-muted' }
        : { label: 'Checking AI…', dot: 'bg-line', text: 'text-muted' }

  return (
    <span title={TOOLTIP} role="status" className={`flex items-center gap-2 text-sm whitespace-nowrap ${text}`}>
      <span aria-hidden className={`size-2 rounded-md ${dot}`} />
      {label}
    </span>
  )
}
