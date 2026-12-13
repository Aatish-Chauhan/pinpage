import { useEffect, useState, type RefObject } from 'react'
import { useAppStore } from '../store/useAppStore'

export type PdfSelection = { text: string; page: number; x: number; y: number }

const TEXT_LAYER = '.react-pdf__Page__textContent'

// Tracks a text selection made in the PDF text layer, with its position inside `containerRef`
// (the scrolling element), so a button can be placed above it.
export function usePdfSelection(containerRef: RefObject<HTMLElement | null>) {
  const [selection, setSelection] = useState<PdfSelection | null>(null)

  useEffect(() => {
    const onPointerUp = () => {
      // Wait a frame so the browser has finished updating the selection.
      requestAnimationFrame(() => {
        const container = containerRef.current
        const sel = window.getSelection()
        const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? ''
        if (!container || !sel || sel.rangeCount === 0 || !text) return
        const range = sel.getRangeAt(0)
        const common = range.commonAncestorContainer
        const el = common instanceof Element ? common : common.parentElement
        // Ignore selections that start or end outside the PDF text.
        if (!el?.closest(TEXT_LAYER) || !container.contains(el)) return

        const r = range.getBoundingClientRect()
        const c = container.getBoundingClientRect()
        setSelection({
          text,
          page: useAppStore.getState().currentPage,
          x: r.left - c.left + container.scrollLeft + r.width / 2,
          y: r.top - c.top + container.scrollTop,
        })
      })
    }
    const onSelectionChange = () => {
      if (window.getSelection()?.isCollapsed) setSelection(null)
    }
    document.addEventListener('pointerup', onPointerUp)
    document.addEventListener('selectionchange', onSelectionChange)
    return () => {
      document.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('selectionchange', onSelectionChange)
    }
  }, [containerRef])

  return { selection, clearSelection: () => setSelection(null) }
}
