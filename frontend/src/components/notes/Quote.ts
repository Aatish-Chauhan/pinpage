import { mergeAttributes, Node, ReactNodeViewRenderer } from '@tiptap/react'
import { QuoteView } from './QuoteView'

// A quote taken from the PDF. The text lives in an attribute (it isn't edited in place)
// and the view ends with a page chip.
export const Quote = Node.create({
  name: 'quote',
  group: 'block',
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
      quote: {
        default: '',
        parseHTML: (el) => el.querySelector('p')?.textContent ?? '',
        rendered: false, // rendered as the <p> below, not as an HTML attribute
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="quote"]' }]
  },

  // Used for copy/paste and HTML export; on screen QuoteView is used instead.
  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'quote' }),
      ['p', {}, node.attrs.quote],
      ['span', { 'data-type': 'page-chip', 'data-doc-id': node.attrs.docId, 'data-page': node.attrs.page }, `p.${node.attrs.page}`],
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(QuoteView)
  },
})
