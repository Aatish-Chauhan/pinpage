import type { PDFDocumentProxy } from 'pdfjs-dist'
import { extractPageTexts, withPageMarkers } from './pdfText'

// Limits from API.md.
const MAX_PAGES = 40
const MAX_CHARS = 120_000
const MIN_CHARS_PER_PAGE = 20 // below this on every page, the PDF is almost certainly scanned images

export function validatePageRange(from: number, to: number, pageCount: number): string | null {
  if (!Number.isInteger(from) || !Number.isInteger(to)) return 'Enter whole page numbers.'
  if (from < 1) return 'From must be 1 or more.'
  if (to < from) return "To can't be before From."
  if (to > pageCount) return `This PDF has only ${pageCount} pages.`
  if (to - from + 1 > MAX_PAGES) return `Pick at most ${MAX_PAGES} pages at a time.`
  return null
}

// Reads pages from..to as "[p.N] text…" for the AI, or explains why it can't.
export async function readPagesForAi(
  pdf: PDFDocumentProxy,
  from: number,
  to: number,
): Promise<{ text: string } | { error: string }> {
  const texts = await extractPageTexts(pdf, from, to)
  if (texts.every((t) => t.length < MIN_CHARS_PER_PAGE)) {
    return { error: "These pages are scanned images, so AI can't read them. Use Snip to capture them into your notes." }
  }
  const text = withPageMarkers(texts, from)
  if (text.length > MAX_CHARS) return { error: 'These pages have too much text for AI in one go. Try fewer pages.' }
  return { text }
}
