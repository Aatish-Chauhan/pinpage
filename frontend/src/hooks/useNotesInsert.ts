import type { Editor } from '@tiptap/react'
import { useEffect, useRef } from 'react'
import { insertNote } from '../lib/insertNote'
import { useAppStore } from '../store/useAppStore'

// Consumes insertIntoNotes() requests once the current document's notes have loaded.
export function useNotesInsert(editor: Editor | null, ready: boolean, fingerprint: string | null) {
  const queue = useAppStore((s) => s.notesInsertQueue)
  // Has the user put the cursor in these notes? Then insert there instead of at the end.
  const cursorPlaced = useRef(false)

  useEffect(() => {
    if (!editor) return
    cursorPlaced.current = false // new document: its cursor position means nothing yet
    const onFocus = () => {
      cursorPlaced.current = true
    }
    editor.on('focus', onFocus)
    return () => {
      editor.off('focus', onFocus)
    }
  }, [editor, fingerprint])

  useEffect(() => {
    if (!editor || !ready || queue.length === 0) return
    const nodes = useAppStore.getState().takeNotesInserts()
    // After the first insert the cursor sits after it, so later ones follow in order.
    nodes.forEach((node, i) => insertNote(editor, node, cursorPlaced.current || i > 0))
  }, [editor, ready, queue])
}
