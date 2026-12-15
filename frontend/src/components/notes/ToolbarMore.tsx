import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ToolbarButton } from './ToolbarButton'

export type Tool = { name: string; title: string; icon: ReactNode; active?: boolean; disabled?: boolean; run: () => void }

// `className` hides a section (with a container query) while its group still fits in the toolbar.
export type MoreSection = { name: string; tools: Tool[]; className: string }

// "⋯" button: lists the toolbar groups that were folded away because the notes pane is narrow.
export function ToolbarMore({ sections, className }: { sections: MoreSection[]; className: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={`relative shrink-0 ${className}`}>
      <ToolbarButton title="More formatting" active={open} onClick={() => setOpen((o) => !o)}>⋯</ToolbarButton>
      {open && (
        <div role="menu" aria-label="More formatting"
          className="absolute top-full left-0 z-50 mt-2 flex w-56 flex-col gap-2 rounded-md border border-line bg-panel p-2">
          {sections.map((s) => (
            <div key={s.name} className={`flex flex-col ${s.className}`}>
              <p className="px-2 py-1 text-xs text-muted">{s.name}</p>
              {s.tools.map((t) => (
                <button key={t.name} type="button" role="menuitem" title={t.title} disabled={t.disabled}
                  onClick={() => {
                    t.run()
                    setOpen(false)
                  }}
                  className={`flex h-8 items-center gap-3 rounded-md px-2 text-left text-sm hover:bg-raised disabled:opacity-40 ${
                    t.active ? 'text-accent' : 'text-ink'
                  }`}>
                  <span aria-hidden className="w-6 text-center">{t.icon}</span>
                  <span className="flex-1">{t.name}</span>
                  {t.active && <span aria-label="on">✓</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
