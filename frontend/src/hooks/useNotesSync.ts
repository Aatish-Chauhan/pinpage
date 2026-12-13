import type { NodeType, Schema } from '@tiptap/pm/model'
import { isNodeEmpty, type Editor, type JSONContent } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { loadNotes, saveNotes, starterNotes } from '../lib/notes'

const SAVE_DELAY_MS = 1000

// --- Cleaning saved notes -------------------------------------------------
// Notes saved with formatting we later removed (e.g. text colour) contain marks, attributes
// or nodes the current editor doesn't know. TipTap would reject the whole note, so we drop
// just the unknown parts and keep all the text.

type Attrs = Record<string, unknown>

function knownAttrs(attrs: Attrs | undefined, spec: Attrs | undefined): Attrs | undefined {
  if (!attrs || !spec) return undefined
  const kept = Object.fromEntries(Object.entries(attrs).filter(([name]) => name in spec))
  return Object.keys(kept).length ? kept : undefined
}

function cleanMarks(marks: JSONContent['marks'], schema: Schema): JSONContent['marks'] {
  const kept = (marks ?? [])
    .filter((m) => m.type && schema.marks[m.type])
    .map((m) => ({ type: m.type, attrs: knownAttrs(m.attrs, schema.marks[m.type].spec.attrs) }))
  return kept.length ? kept : undefined
}

const isInline = (node: JSONContent, schema: Schema) =>
  node.type === 'text' || (node.type !== undefined && schema.nodes[node.type]?.isInline === true)

// Makes already-cleaned children fit their parent: inline-only parents get the inline content
// of any blocks; block parents get loose inline content wrapped in a paragraph.
function fitChildren(children: JSONContent[], parent: NodeType, schema: Schema): JSONContent[] | undefined {
  if (parent.isLeaf) return undefined
  if (parent.inlineContent) {
    return children.flatMap((c) => (isInline(c, schema) ? [c] : (fitChildren(c.content ?? [], parent, schema) ?? [])))
  }
  const out: JSONContent[] = []
  let loose: JSONContent[] = []
  const wrapLoose = () => {
    if (loose.length) out.push({ type: 'paragraph', content: loose })
    loose = []
  }
  for (const c of children) {
    if (isInline(c, schema)) loose.push(c)
    else {
      wrapLoose()
      out.push(c)
    }
  }
  wrapLoose()
  return out
}

// Returns what should replace `node`: itself cleaned, or (if its type is unknown) its children.
function cleanNode(node: JSONContent, schema: Schema): JSONContent[] {
  if (node.type === 'text') {
    return node.text ? [{ type: 'text', text: node.text, marks: cleanMarks(node.marks, schema) }] : []
  }
  const children = (node.content ?? []).flatMap((c) => cleanNode(c, schema))
  const type = node.type ? schema.nodes[node.type] : undefined
  if (!type) return children
  return [{ type: type.name, attrs: knownAttrs(node.attrs, type.spec.attrs), content: fitChildren(children, type, schema) }]
}

function plainText(node: JSONContent): string {
  return node.type === 'text' ? (node.text ?? '') : (node.content ?? []).map(plainText).join(' ')
}

export function sanitizeNotes(content: JSONContent, schema: Schema): JSONContent {
  const docType = schema.topNodeType
  const cleaned: JSONContent = {
    type: docType.name,
    content: fitChildren((content.content ?? []).flatMap((c) => cleanNode(c, schema)), docType, schema),
  }
  try {
    schema.nodeFromJSON(cleaned).check()
    return cleaned
  } catch {
    // Still invalid: fall back to the plain text, one paragraph per top-level block.
    const paragraphs = (content.content ?? [])
      .map((block) => plainText(block).replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] }))
    return { type: docType.name, content: paragraphs.length ? paragraphs : [{ type: 'paragraph' }] }
  }
}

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
      .then(async (stored) => ({ stored, starter: stored ? null : await starterNotes(fingerprint) }))
      .then(({ stored, starter }) => {
        if (cancelled) return
        // errorOnInvalidContent: throw instead of TipTap silently loading an empty document.
        const content = stored ? sanitizeNotes(stored, editor.schema) : starter
        const expectEmpty = !content || isNodeEmpty(editor.schema.nodeFromJSON(content))
        editor.commands.setContent(content ?? '', { emitUpdate: false, errorOnInvalidContent: true })
        if (!expectEmpty && editor.isEmpty) throw new Error('Saved notes loaded as empty')
        // Only now may autosave write to this document's notes.
        loadedFor.current = fingerprint
        editor.setEditable(true)
        setReadyFor(fingerprint)
      })
      .catch((err) => {
        if (cancelled) return
        // Autosave stays off (loadedFor is null) and the editor read-only, so the saved
        // notes are never overwritten. Clear the previous document's notes from view.
        editor.commands.setContent('', { emitUpdate: false })
        console.error('Could not load notes; editing is off for this document so they stay safe', err)
      })
    return () => {
      cancelled = true
      flush() // save the previous document's notes before switching (or leaving the page)
    }
  }, [editor, fingerprint])

  return editor !== null && fingerprint !== null && readyFor === fingerprint
}
