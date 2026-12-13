import type { ReactNode } from 'react'

type Props = {
  value: number // fraction still left, 0–1 (full ring at the start, empty at the end)
  size: number // px
  stroke: number // px
  children?: ReactNode // shown in the middle
}

export function ProgressRing({ value, size, stroke, children }: Props) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const left = Math.min(Math.max(value, 0), 1)

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {/* -rotate-90 so the arc starts at 12 o'clock */}
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - left)}
          className="stroke-accent transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      {children && <div className="relative">{children}</div>}
    </div>
  )
}
