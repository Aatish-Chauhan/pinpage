import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isApiError, summarise } from '../../api/client'
import { buildAiSummaryNode } from '../../lib/noteNodes'
import { extractPageTexts, withPageMarkers } from '../../lib/pdfText'
import { useAppStore } from '../../store/useAppStore'

// Limits from API.md.
const MAX_PAGES = 40
const MAX_CHARS = 120_000
const MIN_CHARS_PER_PAGE = 20 // below this on every page, the PDF is almost certainly scanned images
const SCANNED_MESSAGE = "These pages are scanned images, so AI can't read them. Use Snip to capture them into your notes."

function validate(from: number, to: number, pageCount: number): string | null {
  if (!Number.isInteger(from) || !Number.isInteger(to)) return 'Enter whole page numbers.'
  if (from < 1) return 'From must be 1 or more.'
  if (to < from) return "To can't be before From."
  if (to > pageCount) return `This PDF has only ${pageCount} pages.`
  if (to - from + 1 > MAX_PAGES) return `Pick at most ${MAX_PAGES} pages at a time.`
  return null
}

type Props = { getPdf: () => PDFDocumentProxy | null; onClose: () => void }

// Small, non-blocking dialog: the rest of the app stays usable while it waits.
export function SummariseDialog({ getPdf, onClose }: Props) {
  const pageCount = useAppStore((s) => s.pageCount)
  const [from, setFrom] = useState(() => String(useAppStore.getState().currentPage))
  const [to, setTo] = useState(() => String(useAppStore.getState().currentPage))
  const [busyPages, setBusyPages] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  // If the dialog is closed while waiting, the summary is still added but nothing is shown here.
  const open = useRef(true)

  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  const fail = (message: string) => {
    if (open.current) setError(message)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const f = Number(from)
    const t = Number(to)
    const problem = validate(f, t, pageCount)
    if (problem) return setError(problem)
    const pdf = getPdf()
    const docId = useAppStore.getState().currentDoc
    if (!pdf || !docId) return setError('Open a PDF first.')

    setError(null)
    setBusyPages(t - f + 1)
    try {
      const texts = await extractPageTexts(pdf, f, t)
      if (texts.every((text) => text.length < MIN_CHARS_PER_PAGE)) return fail(SCANNED_MESSAGE)
      const text = withPageMarkers(texts, f)
      if (text.length > MAX_CHARS) return fail('These pages have too much text for one summary. Try fewer pages.')

      const subject = useAppStore.getState().subject.trim()
      const res = await summarise({ text, pageFrom: f, pageTo: t, ...(subject ? { subject } : {}) })
      if (isApiError(res)) return fail(res.error)

      const store = useAppStore.getState()
      if (store.currentDoc !== docId) return fail("You opened a different PDF, so the summary wasn't added.")
      store.insertIntoNotes(buildAiSummaryNode(res, f, t, docId))
      if (open.current) onClose()
    } catch (err) {
      console.error('Summarise failed', err)
      fail("Couldn't read the text of these pages.")
    } finally {
      if (open.current) setBusyPages(null)
    }
  }

  const inputClass = 'w-20 rounded-md border border-line bg-bg px-2 py-2 text-ink disabled:opacity-40'

  return (
    <form
      role="dialog"
      aria-label="Summarise pages"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="absolute right-3 top-2 z-20 flex w-72 flex-col gap-3 rounded-md border border-line bg-panel p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Summarise pages</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-muted hover:text-ink">×</button>
      </div>
      <div className="flex gap-3">
        <label className="flex flex-col gap-2 text-sm text-muted">
          From
          <input type="number" min={1} max={pageCount} value={from} disabled={busyPages !== null}
            onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-2 text-sm text-muted">
          To
          <input type="number" min={1} max={pageCount} value={to} disabled={busyPages !== null}
            onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </label>
      </div>
      {busyPages !== null ? (
        <p role="status" className="text-sm text-muted">
          Summarising {busyPages} {busyPages === 1 ? 'page' : 'pages'}…
        </p>
      ) : (
        error && <p role="alert" className="text-sm text-accent">{error}</p>
      )}
      <button
        type="submit"
        disabled={busyPages !== null}
        className="rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink hover:text-accent disabled:opacity-40"
      >
        Summarise
      </button>
    </form>
  )
}
