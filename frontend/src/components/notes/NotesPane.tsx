import Highlight from '@tiptap/extension-highlight'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useNotesSync } from '../../hooks/useNotesSync'
import { useAppStore } from '../../store/useAppStore'
import { Definition } from './Definition'

export function NotesPane() {
  const currentDoc = useAppStore((s) => s.currentDoc)
  const editor = useEditor({
    extensions: [StarterKit, Highlight, Definition],
    editable: false, // enabled once the current document's notes have loaded
    editorProps: {
      attributes: { class: 'notes-editor', 'aria-label': 'Notes' },
    },
  })
  useNotesSync(editor, currentDoc)

  if (!currentDoc) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        Open a PDF to start taking notes.
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto p-6">
      <EditorContent editor={editor} className="mx-auto max-w-[65ch]" />
    </div>
  )
}
