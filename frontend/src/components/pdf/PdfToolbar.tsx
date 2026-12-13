import type { ChangeEvent, KeyboardEvent } from 'react'
import { useAppStore } from '../../store/useAppStore'

type Props = {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFileChosen: (file: File) => void
  onSummarise: () => void
  snipActive: boolean
  onSnip: () => void
}

const buttonClass =
  'rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink hover:text-accent disabled:opacity-40'

export function PdfToolbar({ zoom, onZoomIn, onZoomOut, onFileChosen, onSummarise, snipActive, onSnip }: Props) {
  const currentPage = useAppStore((s) => s.currentPage)
  const pageCount = useAppStore((s) => s.pageCount)
  const jumpToPage = useAppStore((s) => s.jumpToPage)
  const hasDoc = pageCount > 0

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileChosen(file)
    e.target.value = '' // lets the same file be picked again
  }

  const commitPage = (input: HTMLInputElement) => {
    const n = Number(input.value)
    if (Number.isFinite(n)) jumpToPage(n)
    input.value = String(useAppStore.getState().currentPage)
  }

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitPage(e.currentTarget)
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-panel p-2">
      <label className={`${buttonClass} cursor-pointer`}>
        Open PDF
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleFile} />
      </label>

      <button className={buttonClass} disabled={!hasDoc || currentPage <= 1} onClick={() => jumpToPage(currentPage - 1)}>
        ‹ Prev
      </button>
      <div className="flex items-center gap-2 text-sm text-muted">
        {/* key resets the uncontrolled input whenever the page changes elsewhere */}
        <input
          key={currentPage}
          defaultValue={hasDoc ? currentPage : ''}
          disabled={!hasDoc}
          onKeyDown={handleKey}
          onBlur={(e) => commitPage(e.currentTarget)}
          inputMode="numeric"
          aria-label="Page number"
          className="w-12 rounded-md border border-line bg-bg px-2 py-2 text-center text-ink"
        />
        <span>/ {pageCount || '–'}</span>
      </div>
      <button className={buttonClass} disabled={!hasDoc || currentPage >= pageCount} onClick={() => jumpToPage(currentPage + 1)}>
        Next ›
      </button>

      <div className="ml-auto flex items-center gap-2">
        <button
          className={`${buttonClass} ${snipActive ? 'border-accent text-accent' : ''}`}
          disabled={!hasDoc}
          onClick={onSnip}
          aria-pressed={snipActive}
          title={snipActive ? 'Cancel snip (Esc)' : 'Snip: drag a box on the page to copy it into your notes'}
        >
          Snip
        </button>
        <button className={buttonClass} disabled={!hasDoc} onClick={onSummarise}>
          Summarise
        </button>
        <button className={buttonClass} disabled={!hasDoc} onClick={onZoomOut} aria-label="Zoom out">
          −
        </button>
        <span className="w-12 text-center text-sm text-muted">{Math.round(zoom * 100)}%</span>
        <button className={buttonClass} disabled={!hasDoc} onClick={onZoomIn} aria-label="Zoom in">
          +
        </button>
      </div>
    </div>
  )
}
