import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { useEffect, useState } from 'react'
import { getSnipImage } from '../../lib/snips'
import { PageChipButton } from './PageChipButton'

// Shows a snip's image, loaded from Dexie by id (notes only store the id).
export function SnipView({ node }: NodeViewProps) {
  const { snipId, docId, page } = node.attrs as { snipId: number | null; docId: string | null; page: number }
  const [image, setImage] = useState<{ id: number; url: string } | 'missing' | null>(null)

  useEffect(() => {
    if (snipId === null) return
    let url: string | null = null
    let cancelled = false
    getSnipImage(snipId)
      .then((blob) => {
        if (cancelled) return
        if (!blob) return setImage('missing')
        url = URL.createObjectURL(blob)
        setImage({ id: snipId, url })
      })
      .catch(() => !cancelled && setImage('missing'))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url) // free the image memory when the snip leaves the editor
    }
  }, [snipId])

  const current = image !== null && image !== 'missing' && image.id === snipId ? image : null
  return (
    <NodeViewWrapper data-type="snip" className="flex flex-col items-start gap-2">
      {current ? (
        <img src={current.url} alt={`Snip from page ${page}`} className="max-w-full rounded-md border border-line" draggable={false} />
      ) : (
        <p className="font-sans text-sm text-muted">{image === 'missing' || snipId === null ? 'Snip image not found.' : 'Loading snip…'}</p>
      )}
      {docId !== null && <PageChipButton docId={docId} page={page} />}
    </NodeViewWrapper>
  )
}
