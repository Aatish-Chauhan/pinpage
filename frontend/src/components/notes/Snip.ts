import { mergeAttributes, Node, ReactNodeViewRenderer } from '@tiptap/react'
import { SnipView } from './SnipView'

// An image captured from the PDF. Only the Dexie snip id is stored in the notes, never the image.
export const Snip = Node.create({
  name: 'snip',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      snipId: {
        default: null,
        parseHTML: (el) => Number(el.getAttribute('data-snip-id')) || null,
        renderHTML: (attrs) => ({ 'data-snip-id': attrs.snipId }),
      },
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
    return [{ tag: 'figure[data-type="snip"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['figure', mergeAttributes(HTMLAttributes, { 'data-type': 'snip' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(SnipView)
  },
})
