import type { JSONContent } from '@tiptap/react'
import { db } from '../db'

async function documentIdFor(fingerprint: string): Promise<number | undefined> {
  const doc = await db.documents.where('fingerprint').equals(fingerprint).first()
  return doc?.id
}

export async function loadNotes(fingerprint: string): Promise<JSONContent | null> {
  const documentId = await documentIdFor(fingerprint)
  if (documentId === undefined) return null
  const note = await db.notes.where('documentId').equals(documentId).first()
  return note?.content ?? null
}

// One notes row per document: update it if it exists, otherwise create it.
export async function saveNotes(fingerprint: string, content: JSONContent): Promise<void> {
  const documentId = await documentIdFor(fingerprint)
  if (documentId === undefined) throw new Error(`No document row for ${fingerprint}`)
  const existing = await db.notes.where('documentId').equals(documentId).first()
  if (existing) {
    await db.notes.update(existing.id, { content, updatedAt: Date.now() })
  } else {
    await db.notes.add({ documentId, content, updatedAt: Date.now() })
  }
}

// What a document's notes start as the first time (no notes row yet): the PDF's name as an
// ordinary, editable H1 and an empty line to type in. It's only saved once the user edits.
export async function starterNotes(fingerprint: string): Promise<JSONContent> {
  const doc = await db.documents.where('fingerprint').equals(fingerprint).first()
  const title = doc?.name.replace(/\.pdf$/i, '').trim()
  return {
    type: 'doc',
    content: [
      ...(title ? [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: title }] }] : []),
      { type: 'paragraph' },
    ],
  }
}
