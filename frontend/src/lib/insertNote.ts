import type { Node as PMNode } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import type { Editor, JSONContent } from '@tiptap/react'

const isEmptyParagraph = (node: PMNode) => node.type.name === 'paragraph' && node.content.size === 0

// Where a new block goes: after the top-level block holding the cursor (or replacing it
// if it is an empty paragraph); without a cursor, at the end of the document.
function targetRange(editor: Editor, atCursor: boolean) {
  const { doc, selection } = editor.state
  if (atCursor) {
    const $from = selection.$from
    if ($from.depth === 0) return { from: selection.to, to: selection.to } // e.g. a selected quote
    const start = $from.before(1)
    const end = $from.after(1)
    return isEmptyParagraph($from.node(1)) ? { from: start, to: end } : { from: end, to: end }
  }
  const end = doc.content.size
  const last = doc.lastChild
  return last && isEmptyParagraph(last) ? { from: end - last.nodeSize, to: end } : { from: end, to: end }
}

// Inserts one block, then focuses the editor with the cursor in a sensible place and scrolls to it.
export function insertNote(editor: Editor, node: JSONContent, atCursor: boolean) {
  const { from, to } = targetRange(editor, atCursor)
  const sizeBefore = editor.state.doc.content.size
  const blockBefore = editor.state.doc.resolve(from).nodeBefore
  let start = from

  if (node.type === 'bulletList' && blockBefore?.type.name === 'bulletList') {
    // Add the item to the end of the list right above instead of starting a new list.
    start = from - 1 // just inside the list's closing token
    editor.chain().deleteRange({ from, to }).insertContentAt(start, node.content ?? []).run()
  } else {
    editor.chain().insertContentAt({ from, to }, node).run()
  }

  // Inserted span: size change plus whatever was replaced.
  const end = start + (editor.state.doc.content.size - sizeBefore) + (to - from)
  let cursor: number

  if (node.type === 'definition') {
    let chipPos = -1
    editor.state.doc.nodesBetween(start, end, (n, pos) => {
      if (n.type.name === 'pageChip') chipPos = pos
    })
    cursor = chipPos > 0 ? chipPos - 1 : end - 1 // after "term: ", before the space + chip
  } else if (node.type && editor.schema.nodes[node.type]?.isAtom) {
    // An atom block (quote, snip) can't hold the cursor; use the paragraph after it, adding one if needed.
    const after = editor.state.doc.resolve(end).nodeAfter
    if (!after || !isEmptyParagraph(after)) editor.commands.insertContentAt(end, { type: 'paragraph' })
    cursor = end + 1
  } else {
    cursor = TextSelection.near(editor.state.doc.resolve(end), -1).from // end of the inserted block
  }

  editor.chain().setTextSelection(cursor).focus().scrollIntoView().run()
}
