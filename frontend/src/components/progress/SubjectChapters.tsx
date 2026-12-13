import { useState, type FormEvent } from 'react'
import type { Chapter, Subject } from '../../db'
import { addChapter, cycleChapterStatus, type ChapterStatus } from '../../lib/progress'

type Props = { subject: Subject; chapters: Chapter[] }

const STATUS: Record<ChapterStatus, { label: string; className: string }> = {
  left: { label: 'Left', className: 'text-muted' },
  in_progress: { label: 'In progress', className: 'border-accent text-accent' },
  done: { label: 'Done', className: 'border-sage text-sage' },
}

export function SubjectChapters({ subject, chapters }: Props) {
  const [name, setName] = useState('')
  const done = chapters.filter((c) => c.status === 'done').length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    addChapter(subject.id, name).catch((err) => console.error('Could not add chapter', err))
    setName('')
  }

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
          {chapters.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 text-sm">
              <span className={`truncate ${c.status === 'done' ? 'text-muted line-through' : 'text-ink'}`}>{c.name}</span>
              <button
                onClick={() => cycleChapterStatus(c).catch((err) => console.error('Could not update chapter', err))}
                title="Click to change: left → in progress → done"
                className={`h-8 shrink-0 rounded-md border border-line bg-raised px-3 text-xs whitespace-nowrap ${STATUS[c.status].className}`}
              >
                {STATUS[c.status].label}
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
    </div>
  )
}
