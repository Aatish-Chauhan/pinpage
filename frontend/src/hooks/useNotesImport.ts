import type { Editor, JSONContent } from '@tiptap/react'
import { useCallback, useState } from 'react'
import { db } from '../db'
import { parseBackup, relinkToDoc, restoreSnips, type NotesBackup } from '../lib/notesBackup'
import { fromMarkdown, markdownSource } from '../lib/notesMarkdown'
import { loadNotes, saveNotes } from '../lib/notes'
import { useAppStore } from '../store/useAppStore'
import { sanitizeNotes } from './useNotesSync'

type Incoming = { content: JSONContent; snips: NotesBackup['snips']; target: string } // target = PDF fingerprint

// What the import is waiting for the student to decide.
export type ImportQuestion =
  | { step: 'otherPdf'; backup: NotesBackup; storedHere: boolean }
  | { step: 'replace'; incoming: Incoming; otherPdfName: string | null }

// Any real text, chip, quote or snip in these notes?
const hasContent = (c: JSONContent | null | undefined): boolean =>
  !!c && (Boolean(c.text?.trim()) || ['pageChip', 'quote', 'snip'].includes(c.type ?? '') || (c.content ?? []).some(hasContent))

// Import notes from a Markdown file (into the open PDF) or a JSON backup (exact restore).
export function useNotesImport(editor: Editor, docId: string) {
  const [question, setQuestion] = useState<ImportQuestion | null>(null)
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  const done = (text: string, ok = true) => {
    setQuestion(null)
    setMessage({ text, ok })
  }

  const apply = async (incoming: Incoming, mode: 'replace' | 'append') => {
    const withSnips = await restoreSnips(incoming.content, incoming.snips, incoming.target)
    const content = sanitizeNotes(withSnips, editor.schema)
    if (incoming.target === docId) {
      // Through the editor, so autosave stores it like any other edit (and Undo works).
      if (mode === 'replace') editor.commands.setContent(content, { emitUpdate: true })
      else editor.commands.insertContentAt(editor.state.doc.content.size, content.content ?? [])
      return done('Notes imported ✓')
    }
    // Another PDF on this device: write its notes, then open it.
    const existing = mode === 'append' ? await loadNotes(incoming.target) : null
    await saveNotes(incoming.target, { type: 'doc', content: [...(existing?.content ?? []), ...(content.content ?? [])] })
    useAppStore.getState().requestOpenDoc(incoming.target)
    done('Notes imported ✓ Opening that PDF…')
  }

  // Ask before overwriting notes that already have text.
  const askReplace = async (incoming: Incoming, otherPdfName: string | null = null) => {
    const current = incoming.target === docId ? editor.getJSON() : await loadNotes(incoming.target)
    if (hasContent(current)) setQuestion({ step: 'replace', incoming, otherPdfName })
    else await apply(incoming, 'replace')
  }

  const importFile = async (file: File) => {
    setMessage(null)
    const text = await file.text()
    let backup: NotesBackup | string
    if (/\.json$/i.test(file.name)) {
      backup = parseBackup(text)
      if (typeof backup === 'string') return done(backup, false)
    } else {
      // Markdown: its chips belong to the PDF named in its marker, or to the open PDF if it has none.
      const source = markdownSource(text)
      const fingerprint = source?.fingerprint ?? docId
      backup = {
        format: 'ryze-study-notes',
        version: 1,
        exportedAt: Date.now(),
        pdf: { fingerprint, name: source?.name ?? '', pageCount: 0 },
        content: fromMarkdown(text, fingerprint),
        snips: [],
      }
    }
    if (backup.pdf.fingerprint === docId) return askReplace({ content: backup.content, snips: backup.snips, target: docId })
    const storedHere = (await db.documents.where('fingerprint').equals(backup.pdf.fingerprint).count()) > 0
    setQuestion({ step: 'otherPdf', backup, storedHere })
  }

  // Answers to the "these notes are for another PDF" question.
  const chooseOtherPdf = (backup: NotesBackup) =>
    askReplace({ content: backup.content, snips: backup.snips, target: backup.pdf.fingerprint }, backup.pdf.name)
  const chooseThisPdf = (backup: NotesBackup, keepPageLinks: boolean) =>
    askReplace({ content: relinkToDoc(backup.content, docId, !keepPageLinks), snips: backup.snips, target: docId })

  const clearMessage = useCallback(() => setMessage(null), [])
  const cancel = useCallback(() => setQuestion(null), [])

  const run = (task: Promise<void>) =>
    task.catch((err) => {
      console.error('Import failed', err)
      done("Couldn't import that file.", false)
    })

  return {
    question,
    message,
    clearMessage,
    cancel,
    importFile: (file: File) => run(importFile(file)),
    chooseOtherPdf: (b: NotesBackup) => run(chooseOtherPdf(b)),
    chooseThisPdf: (b: NotesBackup, keepPageLinks: boolean) => run(chooseThisPdf(b, keepPageLinks)),
    apply: (incoming: Incoming, mode: 'replace' | 'append') => run(apply(incoming, mode)),
  }
}
