type Props = {
  from: string
  to: string
  onFrom: (value: string) => void
  onTo: (value: string) => void
  pageCount: number
  disabled?: boolean
}

const inputClass = 'w-20 rounded-md border border-line bg-bg px-2 py-2 text-ink disabled:opacity-40'

// From/To page inputs shared by the Summarise and Quiz dialogs.
export function PageRangeFields({ from, to, onFrom, onTo, pageCount, disabled = false }: Props) {
  return (
    <div className="flex gap-3">
      <label className="flex flex-col gap-2 text-sm text-muted">
        From
        <input type="number" min={1} max={pageCount} value={from} disabled={disabled}
          onChange={(e) => onFrom(e.target.value)} className={inputClass} />
      </label>
      <label className="flex flex-col gap-2 text-sm text-muted">
        To
        <input type="number" min={1} max={pageCount} value={to} disabled={disabled}
          onChange={(e) => onTo(e.target.value)} className={inputClass} />
      </label>
    </div>
  )
}
