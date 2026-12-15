import { NavLink } from 'react-router-dom'
import { AiStatus } from './AiStatus'
import { ThemeToggle } from './ThemeToggle'
import { TimerChip } from './timer/TimerChip'

// The notes pane renders its Export / import menu into this slot (React portal), so the
// top bar doesn't need the editor. Empty on Progress and before a PDF is open.
export const TOPBAR_NOTES_SLOT = 'topbar-notes-actions'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex h-8 items-center rounded-md px-3 text-sm ${isActive ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`

export function TopBar() {
  return (
    <header className="flex h-11 shrink-0 items-center gap-4 border-b border-line bg-panel px-3">
      <TimerChip />
      <nav className="flex gap-2">
        <NavLink to="/" end className={linkClass}>
          Workspace
        </NavLink>
        <NavLink to="/progress" className={linkClass}>
          Progress
        </NavLink>
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <div id={TOPBAR_NOTES_SLOT} className="contents" />
        <AiStatus />
        <ThemeToggle />
      </div>
    </header>
  )
}
