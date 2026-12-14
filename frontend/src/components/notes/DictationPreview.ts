import { Extension, type Editor } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

// Shows the not-yet-final dictated words greyed at the cursor. It is a decoration only:
// never part of the document, so it isn't saved and doesn't touch undo history.
const key = new PluginKey<string>('dictationPreview')

export const DictationPreview = Extension.create({
  name: 'dictationPreview',

  addProseMirrorPlugins() {
    return [
      new Plugin<string>({
        key,
        state: {
          init: () => '',
          apply: (tr, value) => {
            const meta: unknown = tr.getMeta(key)
            return typeof meta === 'string' ? meta : value
          },
        },
        props: {
          decorations(state) {
            const text = key.getState(state)
            if (!text) return null
            const widget = Decoration.widget(
              state.selection.head,
              () => {
                const el = document.createElement('span')
                el.className = 'text-muted italic'
                el.textContent = ` ${text}`
                return el
              },
              { side: 1, key: text },
            )
            return DecorationSet.create(state.doc, [widget])
          },
        },
      }),
    ]
  },
})

export function setDictationPreview(editor: Editor, text: string): void {
  if (editor.isDestroyed) return
  editor.view.dispatch(editor.state.tr.setMeta(key, text))
}
