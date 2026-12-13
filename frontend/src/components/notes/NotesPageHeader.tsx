import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db'

// Read-only title at the top of the notes "page": the PDF's file name, on one line.
export function NotesPageHeader({ docId }: { docId: string }) {
  const name = useLiveQuery(() => db.documents.where('fingerprint').equals(docId).first(), [docId])?.name

  const title = name ? name.replace(/\.pdf$/i, '') : 'Untitled'

  return (
    // 1.1em ≈ 20px at 100% zoom
    <h1 className="mb-3 truncate text-[1.1em] leading-snug font-semibold text-ink" title={title}>
      {title}
    </h1>
  )
}
