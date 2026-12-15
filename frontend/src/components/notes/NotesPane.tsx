import Highlight from '@tiptap/extension-highlight'
import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import StarterKit from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extensions'
import { useDictation } from '../../hooks/useDictation'
import { useNotesInsert } from '../../hooks/useNotesInsert'
import { useNotesSync } from '../../hooks/useNotesSync'
import { useNotesZoom } from '../../hooks/useNotesZoom'
import { useAppStore } from '../../store/useAppStore'
import { TOPBAR_NOTES_SLOT } from '../TopBar'
import { QuizDialog } from '../quiz/QuizDialog'
import { AiSummary } from './AiSummary'
import { Definition } from './Definition'
import { DictationPreview } from './DictationPreview'
import { NotesFileMenu } from './NotesFileMenu'
import { NotesToolbar } from './NotesToolbar'
import { PageChip } from './PageChip'
import { Quote } from './Quote'
import { Snip } from './Snip'
import { VoiceCommandsStrip } from './VoiceCommandsStrip'

export function NotesPane() {
  const currentDoc = useAppStore((s) => s.currentDoc)
  const [quizOpen, setQuizOpen] = useState(false)
  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight,
      Definition,
      PageChip,
      Quote,
      AiSummary,
      Snip,
      DictationPreview,
      // showOnlyCurrent off: the hint under a fresh note's title shows before you click there (CSS picks which empty line)
      Placeholder.configure({ placeholder: 'Start typing, or select text in the PDF…', showOnlyCurrent: false }),
    ],
    editable: false, // enabled once the current document's notes have loaded
    editorProps: {
      attributes: { class: 'notes-editor', 'aria-label': 'Notes' },
    },
  })
  const ready = useNotesSync(editor, currentDoc)
  useNotesInsert(editor, ready, currentDoc)
  const notesZoom = useNotesZoom()
  const dictation = useDictation(editor, ready, currentDoc)
  // The top bar's slot exists only after the first commit, so look it up in an effect.
  const [topBarSlot, setTopBarSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setTopBarSlot(document.getElementById(TOPBAR_NOTES_SLOT)), [])

  if (!currentDoc) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        Open a PDF to start taking notes.
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {topBarSlot && createPortal(<NotesFileMenu editor={editor} docId={currentDoc} ready={ready} />, topBarSlot)}
      <NotesToolbar
        editor={editor}
        zoom={notesZoom}
        dictation={dictation}
        onQuiz={() => setQuizOpen((open) => !open)}
      />
      {dictation.listening && <VoiceCommandsStrip commandsOn={dictation.commandsOn} heard={dictation.heard} />}
      {dictation.error && (
        <p role="alert" className="border-b border-line bg-panel px-3 py-2 text-sm text-accent">{dictation.error}</p>
      )}
      {quizOpen && (
        // zero-height anchor so the dialog floats over the notes (the toolbar clips overflow)
        <div className="relative">
          <QuizDialog editor={editor} onClose={() => setQuizOpen(false)} />
        </div>
      )}
      {/* only this area scrolls, so the toolbar above stays pinned */}
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {/* Up to 80ch of text (ch is measured in this serif, so it grows with zoom) + p-6 on both sides + the border.
            Everything inside sizes in em, so this one font-size is the notes zoom. */}
        <div
          className="relative mx-auto flex min-h-full max-w-[calc(80ch+3rem+2px)] flex-col rounded-md border border-line bg-paper p-6 font-serif"
          style={{ fontSize: `${(18 * notesZoom.zoom) / 100}px` }}
        >
          <span className="absolute top-2 right-3 font-sans text-xs text-muted select-none">saved on this device</span>
          <EditorContent editor={editor} className="flex flex-1 flex-col" />
        </div>
      </div>
    </div>
  )
}
