import { Group, Panel, Separator } from 'react-resizable-panels'
import { NotesPane } from '../components/notes/NotesPane'
import { PdfPane } from '../components/pdf/PdfPane'
import { usePaneLayout } from '../hooks/usePaneLayout'

const edgeButton =
  'flex h-6 w-6 items-center justify-center rounded-md border border-muted bg-raised text-sm leading-none text-ink hover:border-accent hover:text-accent'

function CollapsedStrip({ side, label, onExpand }: { side: 'left' | 'right'; label: string; onExpand: () => void }) {
  return (
    <div className={`flex w-6 shrink-0 items-start justify-center bg-panel pt-2 ${side === 'left' ? 'border-r' : 'border-l'} border-line`}>
      <button className={edgeButton} onClick={onExpand} title={label} aria-label={label}>
        {side === 'left' ? '›' : '‹'}
      </button>
    </div>
  )
}

export function Workspace() {
  const p = usePaneLayout()
  const bothOpen = !p.pdfCollapsed && !p.notesCollapsed

  return (
    <div className="relative flex h-full">
      {p.pdfCollapsed && <CollapsedStrip side="left" label="Show PDF" onExpand={p.expand} />}

      <Group
        orientation="horizontal"
        className="h-full min-w-0 flex-1"
        groupRef={p.groupRef}
        defaultLayout={p.defaultLayout}
        onLayoutChange={p.onLayoutChange}
        onLayoutChanged={p.onLayoutChanged}
      >
        <Panel id="pdf" minSize="20" collapsible className="bg-panel">
          <PdfPane />
        </Panel>
        <Separator className="w-px bg-line hover:bg-accent data-[separator=active]:bg-accent data-[separator=hover]:bg-accent" />
        <Panel id="notes" minSize="30" collapsible className="bg-bg">
          <NotesPane />
        </Panel>
      </Group>

      {p.notesCollapsed && <CollapsedStrip side="right" label="Show notes" onExpand={p.expand} />}

      {/* Sits above the group (not inside the Separator) so clicks don't start a drag. */}
      {bothOpen && (
        <div
          className="absolute top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col gap-2"
          style={{ left: `${p.pdfSize}%` }}
        >
          <button className={edgeButton} onClick={() => p.collapse('pdf')} title="Hide PDF" aria-label="Hide PDF">
            ‹
          </button>
          <button className={edgeButton} onClick={() => p.collapse('notes')} title="Hide notes" aria-label="Hide notes">
            ›
          </button>
        </div>
      )}
    </div>
  )
}
