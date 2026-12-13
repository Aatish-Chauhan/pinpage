import { NavLink } from 'react-router-dom'
import { TimerChip } from './timer/TimerChip'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm ${isActive ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`

export function TopBar() {
  return (
    <header className="flex items-center gap-4 border-b border-line bg-panel px-4 py-2">
      <TimerChip />
      <nav className="flex gap-2">
        <NavLink to="/" end className={linkClass}>
          Workspace
        </NavLink>
        <NavLink to="/progress" className={linkClass}>
          Progress
        </NavLink>
      </nav>
    </header>
  )
}
