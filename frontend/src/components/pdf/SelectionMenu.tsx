import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PdfSelection } from '../../hooks/usePdfSelection'
import { buildNoteNode, type NoteKind } from '../../lib/noteNodes'
import { useAppStore } from '../../store/useAppStore'

const ITEMS: { kind: NoteKind; label: string; key: string }[] = [
  { kind: 'heading', label: 'Heading', key: 'h' },
  { kind: 'text', label: 'Text', key: 't' },
  { kind: 'list', label: 'List', key: 'l' },
  { kind: 'definition', label: 'Definition', key: 'd' },
  { kind: 'highlight', label: 'Highlight', key: 'i' },
  { kind: 'quote', label: 'Quote', key: 'q' },
]

const EDGE = 8 // px kept clear of the pane's edges and of the selection

type Props = { selection: PdfSelection; onClose: () => void }

// Floats above the selected PDF text and sends it to the notes via the store.
export function SelectionMenu({ selection, onClose }: Props) {
  const choose = (kind: NoteKind) => {
    const { currentDoc, insertIntoNotes } = useAppStore.getState()
    if (currentDoc) insertIntoNotes(buildNoteNode(kind, selection.text, currentDoc, selection.page))
    onClose()
  }

  // Keyboard shortcuts while the menu is open. Re-subscribes each render so it sees the latest `choose`.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return // keep Ctrl+C etc. working
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      const item = ITEMS.find((i) => i.key === e.key.toLowerCase())
      if (item) {
        e.preventDefault()
        choose(item.kind)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Centre on the selection, above it if there's room in the visible part of the pane, else below;
  // then clamp inside the visible pane on both axes. selection.* are in the scroll container's
  // content coordinates, so the visible area is scrollLeft/scrollTop + clientWidth/clientHeight.
  // First render is hidden, just to measure the menu.
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  useLayoutEffect(() => {
    const menu = menuRef.current
    const pane = menu?.offsetParent as HTMLElement | null
    if (!menu || !pane) return
    const w = menu.offsetWidth
    const h = menu.offsetHeight
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
    const viewTop = pane.scrollTop + EDGE
    const viewBottom = pane.scrollTop + pane.clientHeight - h - EDGE
    const above = selection.top - h - EDGE
    const top = above >= viewTop ? above : selection.bottom + EDGE
    setPos({
      left: clamp(selection.x - w / 2, pane.scrollLeft + EDGE, pane.scrollLeft + pane.clientWidth - w - EDGE),
      top: clamp(top, viewTop, viewBottom),
    })
  }, [selection.x, selection.top, selection.bottom])

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Add selection to notes"
      // mousedown would otherwise clear the selection before the click lands
      onMouseDown={(e) => e.preventDefault()}
      style={pos ?? { left: EDGE, top: selection.bottom, visibility: 'hidden' }}
      // max width + wrap: on a pane narrower than the menu it goes to two rows instead of overflowing
      className="absolute z-10 flex max-w-[calc(100%-16px)] flex-wrap gap-2 rounded-md border border-line bg-raised p-2"
    >
      {ITEMS.map((item) => (
        <button
          key={item.kind}
          type="button"
          role="menuitem"
          onClick={() => choose(item.kind)}
          className="flex items-center gap-2 rounded-md px-2 py-2 text-sm whitespace-nowrap text-ink hover:bg-panel hover:text-accent"
        >
          {item.label}
          <kbd className="font-sans text-xs text-muted">{item.key.toUpperCase()}</kbd>
        </button>
      ))}
    </div>
  )
}
