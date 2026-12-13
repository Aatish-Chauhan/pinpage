import { useEffect } from 'react'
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

const MENU_HEIGHT = 48 // room needed above the selection; otherwise the menu goes below it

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

  const below = selection.top < MENU_HEIGHT
  return (
    <div
      role="menu"
      aria-label="Add selection to notes"
      // mousedown would otherwise clear the selection before the click lands
      onMouseDown={(e) => e.preventDefault()}
      style={{ left: selection.x, top: below ? selection.bottom : selection.top }}
      className={`absolute z-10 flex -translate-x-1/2 gap-2 rounded-md border border-line bg-raised p-2 ${
        below ? 'mt-2' : '-mt-2 -translate-y-full'
      }`}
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
