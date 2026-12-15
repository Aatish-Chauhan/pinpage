import type { JSONContent } from '@tiptap/react'
import { db } from '../db'
import type { SnipRect } from './snips'

const FORMAT = 'ryze-study-notes'

type BackupSnip = { id: number; page: number; rect: SnipRect; createdAt: number; image: string } // image = data URL

// Everything needed to restore one PDF's notes exactly. The PDF itself is not included.
export type NotesBackup = {
  format: typeof FORMAT
  version: 1
  exportedAt: number
  pdf: { fingerprint: string; name: string; pageCount: number }
  content: JSONContent
  snips: BackupSnip[]
}

function walk(node: JSONContent, fn: (n: JSONContent) => void): void {
  fn(node)
  node.content?.forEach((c) => walk(c, fn))
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

export async function buildBackup(fingerprint: string, content: JSONContent): Promise<NotesBackup> {
  const doc = await db.documents.where('fingerprint').equals(fingerprint).first()
  const snipIds = new Set<number>()
  walk(content, (n) => n.type === 'snip' && typeof n.attrs?.snipId === 'number' && snipIds.add(n.attrs.snipId))
  const rows = await db.snips.bulkGet([...snipIds])
  const snips: BackupSnip[] = []
  for (const row of rows) {
    if (row) snips.push({ id: row.id, page: row.page, rect: row.rect, createdAt: row.createdAt, image: await blobToDataUrl(row.imageBlob) })
  }
  return {
    format: FORMAT,
    version: 1,
    exportedAt: Date.now(),
    pdf: { fingerprint, name: doc?.name ?? '', pageCount: doc?.pageCount ?? 0 },
    content,
    snips,
  }
}

// Returns the backup, or an error message for the student.
export function parseBackup(text: string): NotesBackup | string {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return "This file isn't a notes backup (it isn't valid JSON)."
  }
  const b = data as Partial<NotesBackup>
  if (b?.format !== FORMAT || b.version !== 1 || !b.content || !b.pdf?.fingerprint || !Array.isArray(b.snips)) {
    return "This file isn't a notes backup from this app."
  }
  return b as NotesBackup
}

// Point every page chip, quote, snip and AI summary at `docId`; optionally drop the page chips.
export function relinkToDoc(content: JSONContent, docId: string, dropChips: boolean): JSONContent {
  const copy = structuredClone(content)
  walk(copy, (n) => {
    if (dropChips && n.content) n.content = n.content.filter((c) => c.type !== 'pageChip')
    if (n.attrs && 'docId' in n.attrs) n.attrs.docId = docId
    // Quotes and snips draw their own p.N chip; a null docId tells them to hide it.
    if (dropChips && (n.type === 'quote' || n.type === 'snip') && n.attrs) n.attrs.docId = null
  })
  return copy
}

// Saves the backup's snip images as new rows for `docId` and points the snip nodes at them.
export async function restoreSnips(content: JSONContent, snips: BackupSnip[], docId: string): Promise<JSONContent> {
  const newId = new Map<number, number>()
  for (const s of snips) {
    const imageBlob = await (await fetch(s.image)).blob()
    newId.set(s.id, await db.snips.add({ docId, page: s.page, rect: s.rect, imageBlob, createdAt: s.createdAt }))
  }
  const copy = structuredClone(content)
  walk(copy, (n) => {
    if (n.type === 'snip' && n.attrs) n.attrs.snipId = newId.get(Number(n.attrs.snipId)) ?? null
  })
  return copy
}
