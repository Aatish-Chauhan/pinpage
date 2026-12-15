import { useEffect, useState } from 'react'
import { downloadAnkiFile, toAnkiText } from '../../lib/ankiExport'
import { saveQuizAttempt, type CardResult } from '../../lib/quizAttempts'
import { useAppStore, type QuizSession } from '../../store/useAppStore'
import { PageChipButton } from '../notes/PageChipButton'

const buttonClass = 'rounded-md border border-line bg-raised px-4 py-2 text-ink hover:text-accent'

// Shows the open quiz (if any) over the workspace.
export function QuizOverlay() {
  const session = useAppStore((s) => s.quizSession)
  const closeQuiz = useAppStore((s) => s.closeQuiz)

  useEffect(() => {
    if (!session) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuiz()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [session, closeQuiz])

  if (!session) return null
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-bg/90 p-6">
      {/* key: a new quiz starts with fresh state */}
      <QuizCards key={session.id} session={session} onClose={closeQuiz} />
    </div>
  )
}

function QuizCards({ session, onClose }: { session: QuizSession; onClose: () => void }) {
  const [deck, setDeck] = useState(session.questions)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [missed, setMissed] = useState<typeof deck>([])
  const [results, setResults] = useState<CardResult[]>([]) // first pass only
  const [reviewing, setReviewing] = useState(false)
  const card = deck[index]

  const answer = (gotIt: boolean) => {
    if (!gotIt) setMissed((m) => [...m, card])
    if (!reviewing) {
      const next = [...results, { question: card.question, page: card.page, gotIt }]
      setResults(next)
      // Save once, when the first pass ends ("Review missed" rounds aren't saved again).
      if (index + 1 === deck.length) {
        saveQuizAttempt(session, next).catch((err) => console.error('Could not save quiz attempt', err))
      }
    }
    setIndex((i) => i + 1)
    setRevealed(false)
  }

  const reviewMissed = () => {
    setReviewing(true)
    setDeck(missed)
    setMissed([])
    setIndex(0)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Quiz"
      className="flex w-full max-w-lg flex-col gap-4 rounded-md border border-line bg-panel p-6">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{card ? `Card ${index + 1} of ${deck.length}` : 'Quiz done'}</span>
        <div className="flex items-center gap-2">
          <AnkiExport session={session} />
          <button type="button" onClick={onClose} aria-label="Close quiz" className="px-2 hover:text-ink">×</button>
        </div>
      </div>

      {card ? (
        <>
          <p className="font-serif text-2xl text-ink">{card.question}</p>
          {card.page !== null && (
            <div>
              <PageChipButton docId={session.docId} page={card.page} />
            </div>
          )}
          {revealed ? (
            <>
              <p className="border-t border-line pt-4 font-serif text-lg text-ink">{card.answer}</p>
              <div className="flex gap-3">
                <button type="button" className={buttonClass} onClick={() => answer(true)}>Got it</button>
                <button type="button" className={buttonClass} onClick={() => answer(false)}>Missed it</button>
              </div>
            </>
          ) : (
            <button type="button" className={`${buttonClass} self-start`} onClick={() => setRevealed(true)}>
              Show answer
            </button>
          )}
        </>
      ) : (
        <>
          <p className="font-serif text-4xl text-ink">
            {deck.length - missed.length}/{deck.length}
          </p>
          <div className="flex gap-3">
            {missed.length > 0 && (
              <button type="button" className={buttonClass} onClick={reviewMissed}>Review missed</button>
            )}
            <button type="button" className={buttonClass} onClick={onClose}>Done</button>
          </div>
        </>
      )}
    </div>
  )
}

const smallButton = 'rounded-md border border-line px-2 text-xs text-muted hover:text-ink'
const ANKI_TIP = 'All cards of this quiz, as an Anki text file. In Anki Desktop: File → Import, then pick the file.'

// Copy or download every card of this quiz (not just the missed ones) for Anki.
function AnkiExport({ session }: { session: QuizSession }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)

  const copy = () => {
    navigator.clipboard
      .writeText(toAnkiText(session.questions))
      .then(() => setCopied('yes'), () => setCopied('failed'))
      .finally(() => window.setTimeout(() => setCopied(null), 2000))
  }

  return (
    <>
      <button type="button" className={smallButton} onClick={copy}
        title="Copy all cards as Anki text (question ⇥ answer); paste into a .txt file or Anki's import">
        {copied === 'yes' ? 'Copied ✓' : copied === 'failed' ? "Couldn't copy" : 'Copy for Anki'}
      </button>
      <button type="button" className={smallButton} title={ANKI_TIP}
        onClick={() => downloadAnkiFile(session.questions, session.docId).catch((err) => console.error('Export failed', err))}>
        Export for Anki
      </button>
    </>
  )
}
