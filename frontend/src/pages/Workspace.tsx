import { Group, Panel, Separator } from 'react-resizable-panels'

export function Workspace() {
  return (
    <Group orientation="horizontal" className="h-full">
      <Panel defaultSize="40" minSize="20" className="bg-panel">
        <div className="flex h-full items-center justify-center text-muted">
          PDF pane
        </div>
      </Panel>
      <Separator className="w-1 bg-line hover:bg-accent" />
      <Panel defaultSize="60" minSize="30" className="bg-bg">
        <div className="flex h-full items-center justify-center font-serif text-lg text-muted">
          Notes pane
        </div>
      </Panel>
    </Group>
  )
}
