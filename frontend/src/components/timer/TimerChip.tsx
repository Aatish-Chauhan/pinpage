import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { formatTime } from './formatTime'
import { ProgressRing } from './ProgressRing'
import { TimerPopover } from './TimerPopover'

const statusColour = {
  idle: 'text-ink',
  running: 'text-accent',
  paused: 'text-muted',
  break: 'text-sage',
} as const

export function TimerChip() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const status = useAppStore((s) => s.timerStatus)
  const remainingMs = useAppStore((s) => s.remainingMs)
  const focusMinutes = useAppStore((s) => s.focusMinutes)

  // Close the popover on an outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Focus timer"
        className={`flex h-8 items-center gap-2 rounded-md border border-line bg-raised px-3 text-sm tabular-nums ${statusColour[status]}`}
      >
        {status === 'running' && <ProgressRing value={remainingMs / (focusMinutes * 60_000)} size={14} stroke={2} />}
        {status === 'break' ? 'Break' : formatTime(remainingMs)}
        {status === 'paused' && ' · paused'}
      </button>
      {open && <TimerPopover />}
    </div>
  )
}
