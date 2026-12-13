import { markBreakTaken } from '../../lib/sessions'
import { useAppStore } from '../../store/useAppStore'
import { formatTime } from './formatTime'

export function BreakOverlay() {
  const status = useAppStore((s) => s.timerStatus)
  const remainingMs = useAppStore((s) => s.remainingMs)
  const endsAt = useAppStore((s) => s.endsAt)
  const lastSessionId = useAppStore((s) => s.lastSessionId)
  const endBreak = useAppStore((s) => s.endBreak)

  if (status !== 'break') return null
  const unlocked = endsAt === null // the 60 s break countdown has finished

  const finish = (tookBreak: boolean) => {
    if (tookBreak && lastSessionId !== null) {
      markBreakTaken(lastSessionId).catch((err) => console.error('Could not update session', err))
    }
    endBreak()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="break-title"
        className="flex max-w-md flex-col items-center gap-4 rounded-md border border-line bg-panel p-6 text-center">
        <p className="text-sm text-muted">Focus session done. Nice work!</p>
        <h2 id="break-title" className="font-serif text-2xl text-ink">
          {unlocked ? 'Next timer unlocked 🎉' : 'Dance for 60 seconds to unlock the next timer'}
        </h2>
        {!unlocked && <p className="text-4xl tabular-nums text-accent">{formatTime(remainingMs)}</p>}

        {unlocked ? (
          <button onClick={() => finish(true)}
            className="rounded-md border border-line bg-raised px-4 py-2 text-ink hover:text-accent">
            Back to studying
          </button>
        ) : (
          <button onClick={() => finish(false)} className="text-sm text-muted underline hover:text-ink">
            Just kiddin' — skip and rest
          </button>
        )}

        <p className="border-t border-line pt-4 text-sm text-muted">
          Eye-rest tip (20-20-20): every 20 minutes, look at something about 20 feet (6 m) away for 20 seconds.
        </p>
      </div>
    </div>
  )
}
