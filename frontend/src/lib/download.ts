// Saves text as a file through the browser's normal download.
export function downloadText(filename: string, text: string, type = 'text/plain'): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000) // let the download start first
}

// "Biology ch3.pdf" → "Biology ch3" (safe as part of a file name)
export function baseName(pdfName: string | undefined, fallback: string): string {
  const base = (pdfName ?? '').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').trim()
  return base || fallback
}
