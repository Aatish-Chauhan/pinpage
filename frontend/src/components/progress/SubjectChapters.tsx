import { useState, type FormEvent } from 'react'
import type { Chapter, Subject } from '../../db'
import { addChapter, cycleChapterStatus, deleteChapter, deleteSubject, type ChapterStatus } from '../../lib/progress'

type Props = { subject: Subject; chapters: Chapter[]; hasSessions: boolean }

const STATUS: Record<ChapterStatus, { label: string; className: string }> = {
  left: { label: 'Left', className: 'text-muted' },
  in_progress: { label: 'In progress', className: 'border-accent text-accent' },
  done: { label: 'Done', className: 'border-sage text-sage' },
}

export function SubjectChapters({ subject, chapters, hasSessions }: Props) {
  const [name, setName] = useState('')
  // Inline "are you sure?" (window.confirm is blocked in some browsers, e.g. VS Code's preview).
  const [confirming, setConfirming] = useState<number | 'subject' | null>(null)
  const done = chapters.filter((c) => c.status === 'done').length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    addChapter(subject.id, name).catch((err) => console.error('Could not add chapter', err))
    setName('')
  }

  const removeChapter = (c: Chapter) => {
    setConfirming(null)
    deleteChapter(c.id).catch((err) => console.error('Could not delete chapter', err))
  }

  const removeSubject = () => {
    setConfirming(null)
    deleteSubject(subject.id).catch((err) => console.error('Could not delete subject', err))
  }

  const confirmRow = (question: string, onYes: () => void) => (
    <div className="flex items-center justify-end gap-2 text-xs">
      <span className="min-w-0 flex-1 truncate text-ink">{question}</span>
      <button onClick={onYes} className="h-8 rounded-md border border-line bg-raised px-3 text-accent">Delete</button>
      <button onClick={() => setConfirming(null)} className="h-8 rounded-md border border-line bg-raised px-3 text-ink">
        Cancel
      </button>
    </div>
  )

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-panel p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="truncate font-serif text-lg text-ink">{subject.name}</h3>
        <span className="shrink-0 text-sm text-muted tabular-nums">
          {done} of {chapters.length} done
        </span>
      </div>

      {chapters.length > 0 && (
        <ul className="flex flex-col gap-2">
          {chapters.map((c) => confirming === c.id ? (
            <li key={c.id}>{confirmRow(`Delete chapter "${c.name}"?`, () => removeChapter(c))}</li>
          ) : (
            <li key={c.id} className="flex items-center justify-between gap-3 text-sm">
              <span className={`min-w-0 flex-1 truncate ${c.status === 'done' ? 'text-muted line-through' : 'text-ink'}`}>{c.name}</span>
              <button
                onClick={() => cycleChapterStatus(c).catch((err) => console.error('Could not update chapter', err))}
                title="Click to change: left → in progress → done"
                className={`h-8 shrink-0 rounded-md border border-line bg-raised px-3 text-xs whitespace-nowrap ${STATUS[c.status].className}`}
              >
                {STATUS[c.status].label}
              </button>
              <button
                onClick={() => setConfirming(c.id)}
                aria-label={`Delete chapter ${c.name}`}
                title="Delete chapter"
                className="h-8 w-8 shrink-0 rounded-md text-muted hover:text-accent"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add chapter"
          aria-label={`Add chapter to ${subject.name}`}
          className="h-8 min-w-0 flex-1 rounded-md border border-line bg-bg px-3 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="h-8 rounded-md border border-line bg-raised px-3 text-sm text-ink hover:text-accent disabled:opacity-40"
        >
          Add
        </button>
      </form>

      {confirming === 'subject' ? confirmRow(`Delete "${subject.name}" and its chapters?`, removeSubject) : (
      <button
        onClick={() => !hasSessions && setConfirming('subject')} // aria-disabled, not disabled, so the tooltip still shows
        aria-disabled={hasSessions}
        title={hasSessions ? "This subject has study sessions, so it can't be deleted." : undefined}
        className={`self-end text-xs ${hasSessions ? 'cursor-not-allowed text-muted opacity-40' : 'text-muted hover:text-accent'}`}
      >
        Delete subject
      </button>
      )}
    </div>
  )
}
