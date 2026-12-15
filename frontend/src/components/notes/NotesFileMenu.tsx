import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { db } from '../../db'
import { useNotesImport } from '../../hooks/useNotesImport'
import { baseName, downloadText } from '../../lib/download'
import { buildBackup } from '../../lib/notesBackup'
import { toMarkdown } from '../../lib/notesMarkdown'
import { ImportQuestionPanel } from './ImportQuestionPanel'

type Props = { editor: Editor; docId: string; ready: boolean }

const itemClass = 'w-full rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-raised'

// "Export / import" menu; the notes pane shows it in the top bar.
export function NotesFileMenu({ editor, docId, ready }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const imp = useNotesImport(editor, docId)

  useEffect(() => {
    if (!open && !imp.question) return
    const close = () => {
      setOpen(false)
      imp.cancel()
    }
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, imp.question, imp.cancel])

  useEffect(() => {
    if (!imp.message) return
    const t = window.setTimeout(imp.clearMessage, 4000)
    return () => window.clearTimeout(t)
  }, [imp.message, imp.clearMessage])

  const pdfName = async () => (await db.documents.where('fingerprint').equals(docId).first())?.name

  const exportMarkdown = async () => {
    setOpen(false)
    const name = (await pdfName()) ?? ''
    const md = toMarkdown(editor.getJSON(), { fingerprint: docId, name })
    downloadText(`${baseName(name, 'notes')} notes.md`, md, 'text/markdown')
  }

  const exportBackup = async () => {
    setOpen(false)
    const backup = await buildBackup(docId, editor.getJSON())
    downloadText(`${baseName(backup.pdf.name, 'notes')} notes backup.json`, JSON.stringify(backup), 'application/json')
  }

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be picked again
    if (file) imp.importFile(file)
  }

  const fail = (err: unknown) => console.error('Export failed', err)

  return (
    <div ref={box} className="relative flex items-center font-sans">
      <button type="button" disabled={!ready} onClick={() => setOpen((o) => !o)} aria-expanded={open}
        title="Export your notes for this PDF, or import notes from a file"
        className="flex h-8 items-center rounded-md border border-line bg-raised px-3 text-sm whitespace-nowrap text-ink hover:text-accent disabled:opacity-40">
        Export / import ▾
      </button>
      <input ref={fileInput} type="file" accept=".md,.markdown,.txt,.json,application/json,text/markdown" className="hidden" onChange={onFile} />

      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 flex w-72 flex-col gap-2 rounded-md border border-line bg-panel p-2">
          <button type="button" className={itemClass} onClick={() => exportMarkdown().catch(fail)}>
            Export as Markdown
            <span className="block text-xs text-muted">Readable copy; page chips become "(p.12)"</span>
          </button>
          <button type="button" className={itemClass} onClick={() => exportBackup().catch(fail)}>
            Export backup (.json)
            <span className="block text-xs text-muted">Exact copy with snips, to import later</span>
          </button>
          <button type="button" className={itemClass} onClick={() => { setOpen(false); fileInput.current?.click() }}>
            Import…
            <span className="block text-xs text-muted">A backup (.json) or Markdown (.md) file</span>
          </button>
        </div>
      )}

      {imp.question && <ImportQuestionPanel question={imp.question} imp={imp} />}
      {imp.message && !imp.question && (
        <p role="status" className={`absolute top-full right-0 z-50 mt-2 w-72 rounded-md border border-line bg-panel p-3 text-sm ${imp.message.ok ? 'text-sage' : 'text-accent'}`}>
          {imp.message.text}
        </p>
      )}
    </div>
  )
}
