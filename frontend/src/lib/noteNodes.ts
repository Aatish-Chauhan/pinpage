import type { JSONContent } from '@tiptap/react'

export type NoteKind = 'heading' | 'text' | 'list' | 'definition' | 'highlight' | 'quote'

// Builds the notes JSON for text taken from the PDF. Plain JSON only, so the PDF pane
// can use it without importing anything from the notes editor.
export function buildNoteNode(kind: NoteKind, text: string, docId: string, page: number): JSONContent {
  const chip: JSONContent = { type: 'pageChip', attrs: { docId, page } }
  const withChip = (first: JSONContent): JSONContent[] => [first, { type: 'text', text: ' ' }, chip]
  const plain: JSONContent = { type: 'text', text }

  switch (kind) {
    case 'heading':
      return { type: 'heading', attrs: { level: 2 }, content: withChip(plain) }
    case 'text':
      return { type: 'paragraph', content: withChip(plain) }
    case 'list':
      return {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [{ type: 'paragraph', content: withChip(plain) }] }],
      }
    case 'definition':
      // "term: " + a space before the chip; the cursor goes between them for the meaning.
      return { type: 'definition', content: [{ type: 'text', text: `${text}:  ` }, chip] }
    case 'highlight':
      return { type: 'paragraph', content: withChip({ ...plain, marks: [{ type: 'highlight' }] }) }
    case 'quote':
      return { type: 'quote', attrs: { docId, page, quote: text } }
  }
}
