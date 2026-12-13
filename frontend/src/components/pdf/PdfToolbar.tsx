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
  'flex h-8 shrink-0 items-center whitespace-nowrap rounded-md border border-line bg-raised px-2 text-sm text-ink hover:text-accent disabled:opacity-40'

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
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-panel px-2">
      {/* navigation scrolls (scrollbar hidden) so Snip/Summarise on the right are always visible */}
      <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <label className={`${buttonClass} cursor-pointer`} title="Open PDF">
        Open
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleFile} />
      </label>

      <button className={buttonClass} disabled={!hasDoc || currentPage <= 1} onClick={() => jumpToPage(currentPage - 1)} title="Previous page" aria-label="Previous page">
        ‹
      </button>
      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-muted">
        {/* key resets the uncontrolled input whenever the page changes elsewhere */}
        <input
          key={currentPage}
          defaultValue={hasDoc ? currentPage : ''}
          disabled={!hasDoc}
          onKeyDown={handleKey}
          onBlur={(e) => commitPage(e.currentTarget)}
          inputMode="numeric"
          aria-label="Page number"
          className="h-8 w-12 rounded-md border border-line bg-bg px-2 text-center text-ink"
        />
        <span>/ {pageCount || '–'}</span>
      </div>
      <button className={buttonClass} disabled={!hasDoc || currentPage >= pageCount} onClick={() => jumpToPage(currentPage + 1)} title="Next page" aria-label="Next page">
        ›
      </button>
      </div>

      <div className="flex shrink-0 items-center gap-2">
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
        <div className="flex shrink-0 items-center">
          <button className={buttonClass} disabled={!hasDoc} onClick={onZoomOut} title="Zoom out" aria-label="Zoom out">
            −
          </button>
          <span className="px-2 text-sm tabular-nums text-muted">{Math.round(zoom * 100)}%</span>
          <button className={buttonClass} disabled={!hasDoc} onClick={onZoomIn} title="Zoom in" aria-label="Zoom in">
            +
          </button>
        </div>
      </div>
    </div>
  )
}
