import Highlight from '@tiptap/extension-highlight'
import { EditorContent, useEditor } from '@tiptap/react'
import { useState } from 'react'
import StarterKit from '@tiptap/starter-kit'
import { useNotesInsert } from '../../hooks/useNotesInsert'
import { useNotesSync } from '../../hooks/useNotesSync'
import { useAppStore } from '../../store/useAppStore'
import { QuizDialog } from '../quiz/QuizDialog'
import { AiSummary } from './AiSummary'
import { Definition } from './Definition'
import { NotesToolbar } from './NotesToolbar'
import { PageChip } from './PageChip'
import { Quote } from './Quote'
import { Snip } from './Snip'

export function NotesPane() {
  const currentDoc = useAppStore((s) => s.currentDoc)
  const [quizOpen, setQuizOpen] = useState(false)
  const editor = useEditor({
    extensions: [StarterKit, Highlight, Definition, PageChip, Quote, AiSummary, Snip],
    editable: false, // enabled once the current document's notes have loaded
    editorProps: {
      attributes: { class: 'notes-editor', 'aria-label': 'Notes' },
    },
  })
  const ready = useNotesSync(editor, currentDoc)
  useNotesInsert(editor, ready, currentDoc)

  if (!currentDoc) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        Open a PDF to start taking notes.
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <NotesToolbar editor={editor} onQuiz={() => setQuizOpen((open) => !open)} />
      {quizOpen && (
        // zero-height anchor so the dialog floats over the notes (the toolbar clips overflow)
        <div className="relative">
          <QuizDialog editor={editor} onClose={() => setQuizOpen(false)} />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <EditorContent editor={editor} className="mx-auto max-w-[65ch]" />
      </div>
    </div>
  )
}
