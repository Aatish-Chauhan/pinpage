import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isApiError, quiz } from '../../api/client'
import type { QuizRequest } from '../../api/types'
import { readPagesForAi, validatePageRange } from '../../lib/pageRange'
import { buildQuizItems } from '../../lib/quizItems'
import { useAppStore } from '../../store/useAppStore'
import { PageRangeFields } from '../PageRangeFields'

type Source = 'notes' | 'pdf'
type Props = { editor: Editor; onClose: () => void }

const radioLabel = 'flex items-center gap-2 text-sm text-ink'

// Builds a quiz request from the notes or from PDF pages, then opens the quiz overlay.
export function QuizDialog({ editor, onClose }: Props) {
  const pageCount = useAppStore((s) => s.pageCount)
  const [source, setSource] = useState<Source>('notes')
  const [from, setFrom] = useState(() => String(useAppStore.getState().currentPage))
  const [to, setTo] = useState(() => String(useAppStore.getState().currentPage))
  const [count, setCount] = useState('5')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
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

  // Returns the request, or an error message to show.
  const buildRequest = async (n: number): Promise<QuizRequest | string> => {
    if (source === 'notes') {
      const items = buildQuizItems(editor.getJSON())
      if (items.length === 0) return 'Add some notes first, then I can quiz you on them.'
      return { source: 'notes', items, count: n }
    }
    const f = Number(from)
    const t = Number(to)
    const problem = validatePageRange(f, t, pageCount)
    if (problem) return problem
    const pdf = useAppStore.getState().pdfDoc
    if (!pdf) return 'Open a PDF first.'
    const pages = await readPagesForAi(pdf, f, t)
    if ('error' in pages) return pages.error
    return { source: 'pdf', text: pages.text, pageFrom: f, pageTo: t, count: n }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const n = Number(count)
    if (!Number.isInteger(n) || n < 1 || n > 10) return setError('Pick between 1 and 10 questions.')
    const docId = useAppStore.getState().currentDoc
    if (!docId) return setError('Open a PDF first.')

    setError(null)
    setBusy(true)
    try {
      const req = await buildRequest(n)
      if (typeof req === 'string') return fail(req)
      const res = await quiz(req)
      if (isApiError(res)) return fail(res.error)
      if (res.questions.length === 0) return fail("I couldn't make any questions from that. Try more notes or pages.")
      const from = req.source === 'pdf'
        ? { source: 'pdf' as const, pageFrom: req.pageFrom, pageTo: req.pageTo }
        : { source: 'notes' as const }
      useAppStore.getState().startQuiz(res.questions, docId, from)
      if (open.current) onClose()
    } catch (err) {
      console.error('Quiz failed', err)
      fail("Couldn't make the quiz. Please try again.")
    } finally {
      if (open.current) setBusy(false)
    }
  }

  return (
    <form
      role="dialog"
      aria-label="Quiz me"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="absolute right-3 top-2 z-20 flex w-72 flex-col gap-3 rounded-md border border-line bg-panel p-4 font-sans"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Quiz me</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-muted hover:text-ink">×</button>
      </div>
      <fieldset disabled={busy} className="flex flex-col gap-3">
        <label className={radioLabel}>
          <input type="radio" name="quiz-source" checked={source === 'notes'} onChange={() => setSource('notes')} />
          From my notes
        </label>
        <label className={radioLabel}>
          <input type="radio" name="quiz-source" checked={source === 'pdf'} onChange={() => setSource('pdf')} />
          From PDF pages
        </label>
        {source === 'pdf' && (
          <PageRangeFields from={from} to={to} onFrom={setFrom} onTo={setTo} pageCount={pageCount} />
        )}
        <label className="flex items-center justify-between gap-2 text-sm text-muted">
          Questions
          <input type="number" min={1} max={10} value={count} onChange={(e) => setCount(e.target.value)}
            className="w-20 rounded-md border border-line bg-bg px-2 py-2 text-ink" />
        </label>
      </fieldset>
      {busy ? (
        <p role="status" className="text-sm text-muted">Making your quiz…</p>
      ) : (
        error && <p role="alert" className="text-sm text-accent">{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink hover:text-accent disabled:opacity-40"
      >
        Start quiz
      </button>
    </form>
  )
}
