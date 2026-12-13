import { mergeAttributes, Node, textblockTypeInputRule } from '@tiptap/react'

// A definition block, e.g. "Context switch: saving one process's state…".
// Typing "< " at the start of a line turns it into one.
export const Definition = Node.create({
  name: 'definition',
  group: 'block',
  content: 'inline*',
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="definition"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'definition',
        class: 'border-l-2 border-sage pl-4 font-serif',
      }),
      0,
    ]
  },

  addInputRules() {
    return [textblockTypeInputRule({ find: /^<\s$/, type: this.type })]
  },
})
