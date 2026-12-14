import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db'
import { finishFocusNow } from '../../lib/sessions'
import { useAppStore } from '../../store/useAppStore'
import { BREAK_MS } from '../../store/timerSlice'
import { formatTime } from './formatTime'
import { ProgressRing } from './ProgressRing'

const buttonClass =
  'h-8 rounded-md border border-line bg-raised px-3 text-sm text-ink hover:text-accent disabled:opacity-40'

const PRESETS = [15, 25, 50] // minutes; 25 is the store's default

const statusLabel = { idle: 'Ready', running: 'Focusing', paused: 'Paused', break: 'Break' } as const

export function TimerPopover() {
  const status = useAppStore((s) => s.timerStatus)
  const subject = useAppStore((s) => s.subject)
  const focusMinutes = useAppStore((s) => s.focusMinutes)
  const remainingMs = useAppStore((s) => s.remainingMs)
  const setSubject = useAppStore((s) => s.setSubject)
  const setFocusMinutes = useAppStore((s) => s.setFocusMinutes)
  const startTimer = useAppStore((s) => s.startTimer)
  const pauseTimer = useAppStore((s) => s.pauseTimer)
  const resetTimer = useAppStore((s) => s.resetTimer)
  const subjects = useLiveQuery(() => db.subjects.orderBy('name').toArray(), [])
  const [hint, setHint] = useState('')

  const idle = status === 'idle'
  const active = status === 'running' || status === 'paused'

  const finish = () => {
    finishFocusNow()
      .then((saved) => setHint(saved ? '' : 'Less than a minute, so nothing was saved.'))
      .catch((err) => console.error('Could not save session', err))
  }
  const total = status === 'break' ? BREAK_MS : focusMinutes * 60_000

  const commitMinutes = (input: HTMLInputElement) => {
    setFocusMinutes(Number(input.value))
    input.value = String(useAppStore.getState().focusMinutes)
  }

  return (
    <div className="absolute top-full left-0 z-40 mt-2 flex w-72 flex-col gap-4 rounded-md border border-line bg-panel p-4">
      <div className="flex justify-center">
        <ProgressRing value={remainingMs / total} size={160} stroke={8}>
          <div className="flex flex-col items-center">
            <span className="text-4xl text-ink tabular-nums">{formatTime(remainingMs)}</span>
            <span className="text-xs text-muted">{statusLabel[status]}</span>
          </div>
        </ProgressRing>
      </div>

      {/* presets only apply while idle (the store ignores length changes otherwise) */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          {PRESETS.map((minutes) => (
            <button
              key={minutes}
              disabled={!idle}
              onClick={() => setFocusMinutes(minutes)}
              aria-pressed={focusMinutes === minutes}
              className={`${buttonClass} flex-1 px-2 whitespace-nowrap ${focusMinutes === minutes ? 'border-accent text-accent' : ''}`}
            >
              {minutes} min
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          or custom
          {/* key resets the uncontrolled input if the store value changes */}
          <input
            key={focusMinutes}
            type="number"
            min={1}
            max={120}
            defaultValue={focusMinutes}
            disabled={!idle}
            onBlur={(e) => commitMinutes(e.currentTarget)}
            onKeyDown={(e) => e.key === 'Enter' && commitMinutes(e.currentTarget)}
            aria-label="Focus length in minutes"
            className="h-8 w-16 rounded-md border border-line bg-bg px-2 text-sm text-ink disabled:opacity-40"
          />
          min
        </label>
      </div>

      <label className="flex flex-col gap-2 text-sm text-muted">
        Subject
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Operating Systems"
          list="timer-subjects"
          className="h-8 rounded-md border border-line bg-bg px-3 text-ink"
        />
        <datalist id="timer-subjects">
          {subjects?.map((s) => <option key={s.id} value={s.name} />)}
        </datalist>
      </label>

      <div className="flex gap-2">
        {status === 'running' ? (
          <button className={`${buttonClass} flex-1`} onClick={pauseTimer}>Pause</button>
        ) : (
          <button className={`${buttonClass} flex-1`} onClick={() => { setHint(''); startTimer() }} disabled={status === 'break'}>
            {status === 'paused' ? 'Resume' : 'Start'}
          </button>
        )}
        {active && (
          <button className={`${buttonClass} flex-1 px-2 whitespace-nowrap`} onClick={finish}>Finish now</button>
        )}
        <button className={`${buttonClass} flex-1`} onClick={resetTimer} disabled={!active} title="Discard this session">
          Reset
        </button>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}
