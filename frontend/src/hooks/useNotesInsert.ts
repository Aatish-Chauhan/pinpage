import type { Editor, JSONContent } from '@tiptap/react'
import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'

// Appends nodes at the end of the notes, then an empty paragraph for the cursor.
function appendAtEnd(editor: Editor, nodes: JSONContent[]) {
  const { doc } = editor.state
  const end = doc.content.size
  const last = doc.lastChild
  // Reuse a trailing empty paragraph instead of leaving a blank line above the new node.
  const from = last && last.type.name === 'paragraph' && last.content.size === 0 ? end - last.nodeSize : end
  editor
    .chain()
    .insertContentAt({ from, to: end }, [...nodes, { type: 'paragraph' }])
    .focus('end')
    .scrollIntoView()
    .run()
}

// Consumes insertIntoNotes() requests once the current document's notes have loaded.
export function useNotesInsert(editor: Editor | null, ready: boolean) {
  const queue = useAppStore((s) => s.notesInsertQueue)

  useEffect(() => {
    if (!editor || !ready || queue.length === 0) return
    appendAtEnd(editor, useAppStore.getState().takeNotesInserts())
  }, [editor, ready, queue])
}
