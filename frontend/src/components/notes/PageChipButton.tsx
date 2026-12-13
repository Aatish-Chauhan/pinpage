import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'

const OTHER_DOC_MESSAGE = 'Open the original PDF to jump to this page'

// "p.N" chip. Jumps the PDF only if the chip belongs to the PDF that is open now.
export function PageChipButton({ docId, page }: { docId: string | null; page: number }) {
  const currentDoc = useAppStore((s) => s.currentDoc)
  const jumpToPage = useAppStore((s) => s.jumpToPage)
  const [showTip, setShowTip] = useState(false)
  const canJump = docId !== null && docId === currentDoc

  useEffect(() => {
    if (!showTip) return
    const timer = setTimeout(() => setShowTip(false), 2500)
    return () => clearTimeout(timer)
  }, [showTip])

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => (canJump ? jumpToPage(page) : setShowTip(true))}
        title={canJump ? `Go to page ${page}` : OTHER_DOC_MESSAGE}
        className="rounded-md border border-accent/40 bg-accent/10 px-2 font-sans text-sm text-ink hover:bg-accent/20"
      >
        p.{page}
      </button>
      {showTip && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-10 mb-2 w-max max-w-xs rounded-md border border-line bg-panel p-2 font-sans text-xs text-ink"
        >
          {OTHER_DOC_MESSAGE}
        </span>
      )}
    </span>
  )
}
