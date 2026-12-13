import { Group, Panel, Separator } from 'react-resizable-panels'
import { NotesPane } from '../components/notes/NotesPane'
import { PdfPane } from '../components/pdf/PdfPane'

export function Workspace() {
  return (
    <Group orientation="horizontal" className="h-full">
      <Panel defaultSize="40" minSize="20" className="bg-panel">
        <PdfPane />
      </Panel>
      <Separator className="w-1 bg-line hover:bg-accent" />
      <Panel defaultSize="60" minSize="30" className="bg-bg">
        <NotesPane />
      </Panel>
    </Group>
  )
}
