import { useEffect, useRef, useState, type PointerEvent } from 'react'

export type SnipResult = {
  region: { x: number; y: number; w: number; h: number } // CSS px on the shown page
  pageWidth: number
  pageHeight: number
}

const MIN_SIZE = 10 // px; smaller drags are treated as accidental clicks

type Props = { onSnip: (result: SnipResult) => void; onCancel: () => void }

// Transparent layer over the page while snip mode is on. Covers the text layer,
// so text can't be selected; drag to draw a rectangle.
export function SnipLayer({ onSnip, onCancel }: Props) {
  const layerRef = useRef<HTMLDivElement>(null)
  const [start, setStart] = useState<{ x: number; y: number } | null>(null)
  const [end, setEnd] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])

  // Pointer position inside the layer, kept within the page.
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(Math.max(e.clientX - r.left, 0), r.width),
      y: Math.min(Math.max(e.clientY - r.top, 0), r.height),
    }
  }

  const rect =
    start && end
      ? { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), w: Math.abs(end.x - start.x), h: Math.abs(end.y - start.y) }
      : null

  const handleUp = (e: PointerEvent<HTMLDivElement>) => {
    const layer = layerRef.current
    setStart(null)
    setEnd(null)
    if (!rect || !layer || rect.w < MIN_SIZE || rect.h < MIN_SIZE) return
    onSnip({ region: rect, pageWidth: layer.clientWidth, pageHeight: layer.clientHeight })
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 z-10 cursor-crosshair select-none"
      onPointerDown={(e) => {
        e.preventDefault() // no text selection or dragging
        e.currentTarget.setPointerCapture(e.pointerId)
        const p = point(e)
        setStart(p)
        setEnd(p)
      }}
      onPointerMove={(e) => start && setEnd(point(e))}
      onPointerUp={handleUp}
      onPointerCancel={() => {
        setStart(null)
        setEnd(null)
      }}
    >
      {rect && (
        <div
          className="absolute border-2 border-dashed border-accent"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        />
      )}
    </div>
  )
}
