import { useState } from 'react'

const STORAGE_KEY = 'pinpage.notes.zoom'
const MIN = 80
const MAX = 150
const STEP = 10

function load(): number {
  try {
    const n = Number(localStorage.getItem(STORAGE_KEY))
    if (Number.isFinite(n) && n >= MIN && n <= MAX) return n
  } catch {
    // storage blocked: use the default
  }
  return 100
}

// Notes text size as a percentage; the page's font-size is 18px × zoom / 100.
export function useNotesZoom() {
  const [zoom, setZoom] = useState(load)

  const change = (delta: number) => {
    const next = Math.min(Math.max(zoom + delta, MIN), MAX)
    setZoom(next)
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch {
      // storage full or blocked: zoom just won't be remembered
    }
  }

  return {
    zoom,
    zoomIn: () => change(STEP),
    zoomOut: () => change(-STEP),
    canZoomIn: zoom < MAX,
    canZoomOut: zoom > MIN,
  }
}
