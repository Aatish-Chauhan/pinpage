import { db, type DocumentRow } from '../db'

export async function fingerprintFile(blob: Blob): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

// Insert or update the row for this fingerprint. Returns the page to reopen at.
export async function upsertDocument(file: File, fingerprint: string): Promise<number> {
  const existing = await db.documents.where('fingerprint').equals(fingerprint).first()
  if (existing) {
    await db.documents.update(existing.id, { name: file.name, fileBlob: file, openedAt: Date.now() })
    return existing.lastPage
  }
  await db.documents.add({
    fingerprint,
    name: file.name,
    fileBlob: file,
    pageCount: 0, // filled in once react-pdf has loaded the file
    lastPage: 1,
    openedAt: Date.now(),
  })
  return 1
}

export function getLastOpenedDocument(): Promise<DocumentRow | undefined> {
  return db.documents.orderBy('openedAt').last()
}

export async function updateDocument(fingerprint: string, changes: Partial<Pick<DocumentRow, 'pageCount' | 'lastPage'>>) {
  await db.documents.where('fingerprint').equals(fingerprint).modify(changes)
}
