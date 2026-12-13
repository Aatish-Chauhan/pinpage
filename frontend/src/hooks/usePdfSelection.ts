import { useEffect, useRef, useState, type RefObject } from 'react'
import { useAppStore } from '../store/useAppStore'

export type PdfSelection = {
  text: string
  page: number
  x: number // centre of the selection, in the scroll container's content coordinates
  top: number
  bottom: number
  layoutKey: string
}

const TEXT_LAYER = '.react-pdf__Page__textContent'

// Removes the browser selection if it is inside the PDF area.
function clearBrowserSelection(container: HTMLElement | null) {
  const sel = window.getSelection()
  if (container && sel && sel.rangeCount > 0 && container.contains(sel.anchorNode)) sel.removeAllRanges()
}

// Tracks a text selection in the PDF text layer and where to draw a menu for it.
// `layoutKey` changes with page, zoom and pane width; any change closes the menu.
export function usePdfSelection(containerRef: RefObject<HTMLElement | null>, layoutKey: string) {
  const [selection, setSelection] = useState<PdfSelection | null>(null)
  const layoutKeyRef = useRef(layoutKey)
  const isOpen = useRef(false)

  useEffect(() => {
    isOpen.current = selection !== null
  }, [selection])

  // The page was re-drawn: the old selection and its position are no longer valid.
  useEffect(() => {
    layoutKeyRef.current = layoutKey
    clearBrowserSelection(containerRef.current)
  }, [layoutKey, containerRef])

  useEffect(() => {
    const container = containerRef.current
    const onPointerUp = () => {
      // Wait a frame so the browser has finished updating the selection.
      requestAnimationFrame(() => {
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
          top: r.top - c.top + container.scrollTop,
          bottom: r.bottom - c.top + container.scrollTop,
          layoutKey: layoutKeyRef.current,
        })
      })
    }
    const onSelectionChange = () => {
      if (window.getSelection()?.isCollapsed) setSelection(null)
    }
    // Only while the menu is open: scrolling during a drag-select must not cancel it.
    const onScroll = () => {
      if (!isOpen.current) return
      clearBrowserSelection(container)
      setSelection(null)
    }
    document.addEventListener('pointerup', onPointerUp)
    document.addEventListener('selectionchange', onSelectionChange)
    container?.addEventListener('scroll', onScroll)
    return () => {
      document.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('selectionchange', onSelectionChange)
      container?.removeEventListener('scroll', onScroll)
    }
  }, [containerRef])

  const clearSelection = () => {
    clearBrowserSelection(containerRef.current)
    setSelection(null)
  }

  // Never show a menu positioned for an older layout, even for the frame before it clears.
  const visible = selection && selection.layoutKey === layoutKey ? selection : null
  return { selection: visible, clearSelection }
}
