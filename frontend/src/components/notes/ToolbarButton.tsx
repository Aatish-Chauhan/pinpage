import type { ReactNode } from 'react'

type Props = {
  title: string // shown as the tooltip, with the shortcut
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

export function ToolbarButton({ title, active = false, disabled = false, onClick, children }: Props) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`h-8 min-w-8 shrink-0 whitespace-nowrap rounded-md px-2 text-sm leading-none disabled:opacity-40 ${
        active ? 'bg-raised text-accent' : 'text-ink hover:bg-raised'
      }`}
    >
      {children}
    </button>
  )
}

export function ToolbarDivider() {
  return <span aria-hidden className="mx-2 h-6 w-px shrink-0 bg-line" />
}
