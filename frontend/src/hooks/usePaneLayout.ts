import { useCallback, useRef, useState } from 'react'
import { useGroupRef, type Layout } from 'react-resizable-panels'

const STORAGE_KEY = 'pinpage.workspace.layout'
const DEFAULT_LAYOUT: Layout = { pdf: 40, notes: 60 }

// `layout` is what's on screen (a collapsed pane is 0); `open` is the last layout
// with both panes visible, so expanding after a reload has a size to go back to.
type Saved = { layout: Layout; open: Layout }

function isValid(l: unknown): l is Layout {
  const o = l as Layout | null
  return !!o && typeof o.pdf === 'number' && typeof o.notes === 'number'
}

function load(): Saved {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null
    if (parsed && isValid(parsed.layout) && isValid(parsed.open)) return { layout: parsed.layout, open: parsed.open }
  } catch {
    // private mode / bad JSON: fall back to defaults
  }
  return { layout: DEFAULT_LAYOUT, open: DEFAULT_LAYOUT }
}

function save(saved: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    // storage full or blocked: layout just won't be remembered
  }
}

const isClosed = (size: number | undefined) => size !== undefined && size < 1

export function usePaneLayout() {
  const groupRef = useGroupRef()
  const [initial] = useState(load)
  const saved = useRef<Saved>(initial)
  const [layout, setLayout] = useState<Layout>(initial.layout)

  const onLayoutChanged = useCallback((next: Layout) => {
    const open = isClosed(next.pdf) || isClosed(next.notes) ? saved.current.open : next
    saved.current = { layout: next, open }
    setLayout(next)
    save(saved.current)
  }, [])

  // Collapse by giving the whole width to the other pane.
  const collapse = (pane: 'pdf' | 'notes') =>
    groupRef.current?.setLayout(pane === 'pdf' ? { pdf: 0, notes: 100 } : { pdf: 100, notes: 0 })

  const expand = () => groupRef.current?.setLayout(saved.current.open)

  return {
    groupRef,
    defaultLayout: initial.layout,
    onLayoutChange: setLayout,
    onLayoutChanged,
    pdfSize: layout.pdf ?? DEFAULT_LAYOUT.pdf,
    pdfCollapsed: isClosed(layout.pdf),
    notesCollapsed: isClosed(layout.notes),
    collapse,
    expand,
  }
}
