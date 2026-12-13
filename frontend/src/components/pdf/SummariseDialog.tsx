import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isApiError, summarise } from '../../api/client'
import { buildAiSummaryNode } from '../../lib/noteNodes'
import { readPagesForAi, validatePageRange } from '../../lib/pageRange'
import { useAppStore } from '../../store/useAppStore'
import { PageRangeFields } from '../PageRangeFields'

// Small, non-blocking dialog: the rest of the app stays usable while it waits.
export function SummariseDialog({ onClose }: { onClose: () => void }) {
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
    const problem = validatePageRange(f, t, pageCount)
    if (problem) return setError(problem)
    const { pdfDoc, currentDoc: docId } = useAppStore.getState()
    if (!pdfDoc || !docId) return setError('Open a PDF first.')

    setError(null)
    setBusyPages(t - f + 1)
    try {
      const pages = await readPagesForAi(pdfDoc, f, t)
      if ('error' in pages) return fail(pages.error)

      const subject = useAppStore.getState().subject.trim()
      const res = await summarise({ text: pages.text, pageFrom: f, pageTo: t, ...(subject ? { subject } : {}) })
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
      <PageRangeFields from={from} to={to} onFrom={setFrom} onTo={setTo} pageCount={pageCount} disabled={busyPages !== null} />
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
