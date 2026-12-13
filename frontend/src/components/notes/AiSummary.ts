import { Plugin, PluginKey } from '@tiptap/pm/state'
import { getChangedRanges, mergeAttributes, Node, ReactNodeViewRenderer } from '@tiptap/react'
import { AiSummaryView } from './AiSummaryView'

// Sage card holding an AI summary of pages pageFrom–pageTo. Its content is ordinary,
// editable notes; `edited` flips to true the first time the user changes anything inside.
export const AiSummary = Node.create({
  name: 'aiSummary',
  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true, // Backspace at the start doesn't merge the card into the block above

  addAttributes() {
    return {
      docId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-doc-id'),
        renderHTML: (attrs) => ({ 'data-doc-id': attrs.docId }),
      },
      pageFrom: {
        default: 1,
        parseHTML: (el) => Number(el.getAttribute('data-page-from')) || 1,
        renderHTML: (attrs) => ({ 'data-page-from': attrs.pageFrom }),
      },
      pageTo: {
        default: 1,
        parseHTML: (el) => Number(el.getAttribute('data-page-to')) || 1,
        renderHTML: (attrs) => ({ 'data-page-to': attrs.pageTo }),
      },
      edited: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-edited') === 'true',
        renderHTML: (attrs) => ({ 'data-edited': String(attrs.edited) }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="ai-summary"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'ai-summary' }), 0]
  },

  addNodeView() {
    return ReactNodeViewRenderer(AiSummaryView)
  },

  addProseMirrorPlugins() {
    const type = this.type
    return [
      new Plugin({
        key: new PluginKey('aiSummaryEdited'),
        // After each change, mark any not-yet-edited card whose *inside* changed.
        // Inserting, deleting or loading a whole card touches its edges, so it doesn't count.
        appendTransaction(transactions, _oldState, newState) {
          const ranges: { from: number; to: number }[] = []
          transactions.forEach((tr, i) => {
            if (!tr.docChanged) return
            for (const { newRange } of getChangedRanges(tr)) {
              let { from, to } = newRange
              for (const later of transactions.slice(i + 1)) {
                from = later.mapping.map(from)
                to = later.mapping.map(to)
              }
              ranges.push({ from, to })
            }
          })
          if (ranges.length === 0) return null

          const toMark: number[] = []
          newState.doc.descendants((node, pos) => {
            if (node.type !== type) return true
            const start = pos + 1
            const end = pos + node.nodeSize - 1
            if (!node.attrs.edited && ranges.some((r) => r.from >= start && r.to <= end)) toMark.push(pos)
            return false // no cards inside cards
          })
          if (toMark.length === 0) return null

          const tr = newState.tr
          for (const pos of toMark) tr.setNodeAttribute(pos, 'edited', true)
          return tr
        },
      }),
    ]
  },
})
