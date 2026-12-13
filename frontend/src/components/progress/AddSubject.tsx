import { useState, type FormEvent } from 'react'
import { addSubject } from '../../lib/progress'

// Lets a subject (and then its chapters) be planned before any session is timed.
export function AddSubject() {
  const [name, setName] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    addSubject(name).catch((err) => console.error('Could not add subject', err))
    setName('')
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Add subject"
        aria-label="Add subject"
        className="h-8 w-56 min-w-0 rounded-md border border-line bg-bg px-3 text-sm text-ink"
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="h-8 rounded-md border border-line bg-raised px-3 text-sm text-ink hover:text-accent disabled:opacity-40"
      >
        Add
      </button>
    </form>
  )
}
