import type { PDFDocumentProxy } from 'pdfjs-dist'

// Plain text of pages from..to (inclusive), one string per page, whitespace collapsed.
export async function extractPageTexts(pdf: PDFDocumentProxy, from: number, to: number): Promise<string[]> {
  const texts: string[] = []
  for (let n = from; n <= to; n++) {
    const page = await pdf.getPage(n)
    const content = await page.getTextContent()
    const text = content.items
      .map((item) => ('str' in item ? item.str + (item.hasEOL ? ' ' : '') : ''))
      .join('')
    texts.push(text.replace(/\s+/g, ' ').trim())
  }
  return texts
}

// API.md format: "[p.40] text… [p.41] text…"
export function withPageMarkers(texts: string[], from: number): string {
  return texts.map((text, i) => `[p.${from + i}] ${text}`).join(' ')
}
