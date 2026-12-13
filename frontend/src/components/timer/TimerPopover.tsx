import { useAppStore } from '../../store/useAppStore'

const buttonClass =
  'rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink hover:text-accent disabled:opacity-40'

export function TimerPopover() {
  const status = useAppStore((s) => s.timerStatus)
  const subject = useAppStore((s) => s.subject)
  const focusMinutes = useAppStore((s) => s.focusMinutes)
  const setSubject = useAppStore((s) => s.setSubject)
  const setFocusMinutes = useAppStore((s) => s.setFocusMinutes)
  const startTimer = useAppStore((s) => s.startTimer)
  const pauseTimer = useAppStore((s) => s.pauseTimer)
  const resetTimer = useAppStore((s) => s.resetTimer)

  const commitMinutes = (input: HTMLInputElement) => {
    setFocusMinutes(Number(input.value))
    input.value = String(useAppStore.getState().focusMinutes)
  }

  return (
    <div className="absolute left-0 top-full z-40 mt-2 flex w-64 flex-col gap-3 rounded-md border border-line bg-panel p-4">
      <label className="flex flex-col gap-2 text-sm text-muted">
        Subject
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Operating Systems"
          className="rounded-md border border-line bg-bg px-3 py-2 text-ink"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm text-muted">
        Focus length (minutes)
        {/* key resets the uncontrolled input if the store value changes */}
        <input
          key={focusMinutes}
          type="number"
          min={1}
          max={120}
          defaultValue={focusMinutes}
          disabled={status !== 'idle'}
          onBlur={(e) => commitMinutes(e.currentTarget)}
          onKeyDown={(e) => e.key === 'Enter' && commitMinutes(e.currentTarget)}
          className="rounded-md border border-line bg-bg px-3 py-2 text-ink disabled:opacity-40"
        />
      </label>
      <div className="flex gap-2">
        {status === 'running' ? (
          <button className={buttonClass} onClick={pauseTimer}>Pause</button>
        ) : (
          <button className={buttonClass} onClick={startTimer} disabled={status === 'break'}>
            {status === 'paused' ? 'Resume' : 'Start'}
          </button>
        )}
        <button className={buttonClass} onClick={resetTimer} disabled={status === 'idle' || status === 'break'}>
          Reset
        </button>
      </div>
    </div>
  )
}
