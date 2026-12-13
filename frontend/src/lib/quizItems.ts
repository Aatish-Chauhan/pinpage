import type { JSONContent } from '@tiptap/react'
import type { QuizItem } from '../api/types'

const MAX_ITEMS = 100 // API.md: 1–100 items

const clean = (text: string) => text.replace(/\s+/g, ' ').trim()

// All text inside a node (page chips have no text, so they're skipped).
function textOf(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return ' '
  return (node.content ?? []).map(textOf).join('')
}

// Page of the first page chip inside a node, or null.
function chipPage(node: JSONContent): number | null {
  if (node.type === 'pageChip') return typeof node.attrs?.page === 'number' ? node.attrs.page : null
  for (const child of node.content ?? []) {
    const page = chipPage(child)
    if (page !== null) return page
  }
  return null
}

function highlightedText(node: JSONContent): string {
  return (node.content ?? [])
    .filter((c) => c.type === 'text' && c.marks?.some((m) => m.type === 'highlight'))
    .map((c) => c.text ?? '')
    .join(' ')
}

// Turns the notes into quiz items: definitions, highlights, quotes, and other text as "note".
export function buildQuizItems(doc: JSONContent): QuizItem[] {
  const items: QuizItem[] = []
  const add = (type: QuizItem['type'], text: string, page: number | null) => {
    const t = clean(text)
    if (t) items.push({ type, text: t, page })
  }

  const walk = (node: JSONContent) => {
    switch (node.type) {
      case 'quote':
        add('quote', String(node.attrs?.quote ?? ''), typeof node.attrs?.page === 'number' ? node.attrs.page : null)
        return
      case 'definition':
        add('definition', textOf(node), chipPage(node))
        return
      case 'paragraph':
      case 'heading': {
        const highlighted = highlightedText(node)
        // Send the whole block for context; the highlight only decides the item's type.
        if (clean(highlighted)) add('highlight', textOf(node), chipPage(node))
        else add('note', textOf(node), chipPage(node))
        return
      }
      default:
        // doc, lists, list items, blockquotes, AI summary cards: look inside
        node.content?.forEach(walk)
    }
  }
  walk(doc)
  return items.slice(-MAX_ITEMS)
}
