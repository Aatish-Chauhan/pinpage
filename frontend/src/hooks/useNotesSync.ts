import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { loadNotes, saveNotes } from '../lib/notes'

const SAVE_DELAY_MS = 1000

// Loads the notes for `fingerprint` into the editor and autosaves edits back to Dexie.
// Returns true once the notes for `fingerprint` are in the editor.
export function useNotesSync(editor: Editor | null, fingerprint: string | null) {
  // Which document the editor content currently belongs to. null while loading,
  // so edits made then are never saved under the wrong document.
  const loadedFor = useRef<string | null>(null)
  const pending = useRef<{ timer: number; save: () => void } | null>(null)
  const [readyFor, setReadyFor] = useState<string | null>(null)

  const flush = () => {
    if (!pending.current) return
    clearTimeout(pending.current.timer)
    pending.current.save()
    pending.current = null
  }

  useEffect(() => {
    if (!editor) return
    const onUpdate = () => {
      const fp = loadedFor.current
      if (!fp) return
      if (pending.current) clearTimeout(pending.current.timer)
      const save = () => {
        saveNotes(fp, editor.getJSON()).catch((err) => console.error('Could not save notes', err))
      }
      pending.current = { timer: window.setTimeout(() => { pending.current = null; save() }, SAVE_DELAY_MS), save }
    }
    editor.on('update', onUpdate)
    return () => {
      editor.off('update', onUpdate)
    }
  }, [editor])

  useEffect(() => {
    if (!editor || !fingerprint) return
    let cancelled = false
    loadedFor.current = null
    editor.setEditable(false)
    loadNotes(fingerprint)
      .then((content) => {
        if (cancelled) return
        editor.commands.setContent(content ?? '', { emitUpdate: false })
        loadedFor.current = fingerprint
        editor.setEditable(true)
        setReadyFor(fingerprint)
      })
      .catch((err) => console.error('Could not load notes', err))
    return () => {
      cancelled = true
      flush() // save the previous document's notes before switching (or leaving the page)
    }
  }, [editor, fingerprint])

  return editor !== null && fingerprint !== null && readyFor === fingerprint
}
