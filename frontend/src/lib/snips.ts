import { db, type Snip } from '../db'

export type SnipRect = Snip['rect'] // fractions of the page, 0–1

export async function saveSnip(docId: string, page: number, rect: SnipRect, imageBlob: Blob): Promise<number> {
  return db.snips.add({ docId, page, rect, imageBlob, createdAt: Date.now() })
}

export async function getSnipImage(id: number): Promise<Blob | undefined> {
  return (await db.snips.get(id))?.imageBlob
}

// Copies a region (CSS px of the shown page) out of the rendered page canvas as a PNG.
export function cropCanvas(
  canvas: HTMLCanvasElement,
  shownWidth: number,
  region: { x: number; y: number; w: number; h: number },
): Promise<Blob> {
  const scale = canvas.width / shownWidth // canvas pixels per CSS px (devicePixelRatio)
  const out = document.createElement('canvas')
  out.width = Math.round(region.w * scale)
  out.height = Math.round(region.h * scale)
  const ctx = out.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Canvas 2D context unavailable'))
  ctx.drawImage(canvas, region.x * scale, region.y * scale, out.width, out.height, 0, 0, out.width, out.height)
  return new Promise((resolve, reject) =>
    out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode PNG'))), 'image/png'),
  )
}
