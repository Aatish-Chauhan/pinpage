import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { listRecentDocuments } from '../../lib/documents'
import { daysAgo } from '../../lib/subjectStats'
import { useAppStore } from '../../store/useAppStore'

type ListProps = { onPick: (fingerprint: string) => void }

// The last 15 PDFs opened on this device, newest first. Clicking one reopens it from IndexedDB.
export function RecentList({ onPick }: ListProps) {
  const docs = useLiveQuery(() => listRecentDocuments(), [])
  const currentDoc = useAppStore((s) => s.currentDoc)

  if (!docs) return null
  if (docs.length === 0) return <p className="p-2 text-sm text-muted">No PDFs opened yet.</p>

  const now = Date.now()
  return (
    <ul className="flex flex-col gap-2">
      {docs.map((d) => {
        const open = d.fingerprint === currentDoc
        return (
          <li key={d.id}>
            <button
              type="button"
              disabled={open}
              onClick={() => onPick(d.fingerprint)}
              className="flex w-full flex-col gap-2 rounded-md p-2 text-left hover:bg-raised disabled:cursor-default disabled:hover:bg-transparent"
            >
              <span className="flex w-full items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-sm text-ink" title={d.name}>{d.name}</span>
                {open && <span className="shrink-0 text-xs text-accent">open now</span>}
              </span>
              <span className="text-xs text-muted tabular-nums">
                p.{d.lastPage}{d.pageCount > 0 ? ` of ${d.pageCount}` : ''} · opened {daysAgo(d.openedAt, now)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

// "Recent" button for the PDF toolbar, with the list in a dropdown.
export function RecentMenu({ onPick, buttonClass }: ListProps & { buttonClass: string }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" className={buttonClass} onClick={() => setOpen((o) => !o)} aria-expanded={open}
        title="Reopen a PDF from this device">
        Recent ▾
      </button>
      {open && (
        <div className="absolute top-full left-0 z-40 mt-2 max-h-96 w-80 overflow-auto rounded-md border border-line bg-panel p-2">
          <RecentList
            onPick={(fingerprint) => {
              setOpen(false)
              onPick(fingerprint)
            }}
          />
        </div>
      )}
    </div>
  )
}
