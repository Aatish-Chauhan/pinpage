import type { PdfSelection } from '../../hooks/usePdfSelection'
import { useAppStore } from '../../store/useAppStore'

type Props = { selection: PdfSelection; onDone: () => void }

// Floats above the selected PDF text. Sends a quote node to the notes via the store.
export function AddToNotesButton({ selection, onDone }: Props) {
  const handleClick = () => {
    const { currentDoc, insertIntoNotes } = useAppStore.getState()
    if (!currentDoc) return
    insertIntoNotes({
      type: 'quote',
      attrs: { docId: currentDoc, page: selection.page, quote: selection.text },
    })
    window.getSelection()?.removeAllRanges()
    onDone()
  }

  return (
    <button
      type="button"
      // mousedown would otherwise clear the selection before the click lands
      onMouseDown={(e) => e.preventDefault()}
      onClick={handleClick}
      style={{ left: selection.x, top: selection.y }}
      className="absolute z-10 -mt-2 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-raised px-3 py-2 text-sm text-accent hover:bg-panel"
    >
      Add to notes
    </button>
  )
}
