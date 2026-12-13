import { mergeAttributes, Node, ReactNodeViewRenderer } from '@tiptap/react'
import { PageChipView } from './PageChipView'

// Inline "p.N" chip pointing at a page of a specific PDF (docId = fingerprint).
export const PageChip = Node.create({
  name: 'pageChip',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      docId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-doc-id'),
        renderHTML: (attrs) => ({ 'data-doc-id': attrs.docId }),
      },
      page: {
        default: 1,
        parseHTML: (el) => Number(el.getAttribute('data-page')) || 1,
        renderHTML: (attrs) => ({ 'data-page': attrs.page }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-type="page-chip"]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'page-chip' }), `p.${node.attrs.page}`]
  },

  addNodeView() {
    return ReactNodeViewRenderer(PageChipView, { as: 'span' })
  },
})
