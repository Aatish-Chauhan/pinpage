import { useEditorState, type Editor } from '@tiptap/react'
import type { useNotesZoom } from '../../hooks/useNotesZoom'
import { ToolbarButton, ToolbarDivider } from './ToolbarButton'

type BlockStyle = 'paragraph' | 'h1' | 'h2' | 'h3' | 'definition'

const BLOCK_STYLES: { value: Exclude<BlockStyle, 'definition'>; label: string }[] = [
  { value: 'paragraph', label: 'Normal text' },
  { value: 'h1', label: 'Title' },
  { value: 'h2', label: 'Heading' },
  { value: 'h3', label: 'Subheading' },
]

// Word-style formatting bar for the notes editor, kept to one row.
type Props = { editor: Editor; zoom: ReturnType<typeof useNotesZoom>; onQuiz: () => void }

export function NotesToolbar({ editor, zoom, onQuiz }: Props) {
  // The editor doesn't re-render React on every change, so subscribe to just what the bar shows.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      editable: e.isEditable,
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      block: (e.isActive('heading', { level: 1 })
        ? 'h1'
        : e.isActive('heading', { level: 2 })
          ? 'h2'
          : e.isActive('heading', { level: 3 })
            ? 'h3'
            : e.isActive('definition')
              ? 'definition'
              : 'paragraph') as BlockStyle,
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      highlight: e.isActive('highlight'),
      bulletList: e.isActive('bulletList'),
      orderedList: e.isActive('orderedList'),
      blockquote: e.isActive('blockquote'),
    }),
  })

  const chain = () => editor.chain().focus()
  const off = !state.editable

  const setBlock = (value: BlockStyle) => {
    if (value === 'paragraph') chain().setParagraph().run()
    else if (value !== 'definition') chain().setHeading({ level: Number(value[1]) as 1 | 2 | 3 }).run()
  }

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      // keep the editor's selection when a button is pressed
      onMouseDown={(e) => {
        if (!(e.target instanceof HTMLSelectElement)) e.preventDefault()
      }}
      className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-panel px-3"
    >
      {/* secondary tools scroll (scrollbar hidden) so the pinned group on the right is always visible */}
      <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ToolbarButton title="Undo (Ctrl+Z)" disabled={off || !state.canUndo} onClick={() => chain().undo().run()}>↶</ToolbarButton>
      <ToolbarButton title="Redo (Ctrl+Shift+Z)" disabled={off || !state.canRedo} onClick={() => chain().redo().run()}>↷</ToolbarButton>
      <ToolbarDivider />

      <select
        aria-label="Text style"
        title="Text style"
        value={state.block}
        disabled={off}
        onChange={(e) => setBlock(e.target.value as BlockStyle)}
        className="h-8 shrink-0 rounded-md border border-line bg-bg px-2 text-sm text-ink disabled:opacity-40"
      >
        {BLOCK_STYLES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
        {/* only shown while the cursor is in a definition; use the Define button to change it */}
        <option value="definition" hidden>Definition</option>
      </select>
      <ToolbarDivider />

      <ToolbarButton title="Bold (Ctrl+B)" active={state.bold} disabled={off} onClick={() => chain().toggleBold().run()}>
        <span className="font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton title="Italic (Ctrl+I)" active={state.italic} disabled={off} onClick={() => chain().toggleItalic().run()}>
        <span className="font-serif italic">I</span>
      </ToolbarButton>
      <ToolbarButton title="Underline (Ctrl+U)" active={state.underline} disabled={off} onClick={() => chain().toggleUnderline().run()}>
        <span className="underline">U</span>
      </ToolbarButton>
      <ToolbarButton title="Highlight (Ctrl+Shift+H, or ==text==)" active={state.highlight} disabled={off} onClick={() => chain().toggleHighlight().run()}>
        <span className="rounded-md bg-accent/35 px-2">H</span>
      </ToolbarButton>
      <ToolbarDivider />

      <ToolbarButton title="Bulleted list (Ctrl+Shift+8)" active={state.bulletList} disabled={off} onClick={() => chain().toggleBulletList().run()}>•≡</ToolbarButton>
      <ToolbarButton title="Numbered list (Ctrl+Shift+7)" active={state.orderedList} disabled={off} onClick={() => chain().toggleOrderedList().run()}>1≡</ToolbarButton>
      <ToolbarButton title="Quote block (Ctrl+Shift+B, or > )" active={state.blockquote} disabled={off} onClick={() => chain().toggleBlockquote().run()}>❝</ToolbarButton>
      <ToolbarDivider />

      <ToolbarButton title="Clear formatting" disabled={off} onClick={() => chain().unsetAllMarks().clearNodes().run()}>
        <span className="line-through decoration-accent">T</span>
      </ToolbarButton>
      <ToolbarDivider />

      <ToolbarButton title="Smaller notes text" disabled={!zoom.canZoomOut} onClick={zoom.zoomOut}>−</ToolbarButton>
      <span className="shrink-0 font-sans text-sm text-muted tabular-nums">{zoom.zoom}%</span>
      <ToolbarButton title="Larger notes text" disabled={!zoom.canZoomIn} onClick={zoom.zoomIn}>+</ToolbarButton>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ToolbarDivider />
        <ToolbarButton title="Definition (or < at line start)" active={state.block === 'definition'} disabled={off} onClick={() => chain().toggleNode('definition', 'paragraph').run()}>
          <span className="whitespace-nowrap">Define</span>
        </ToolbarButton>
        <ToolbarDivider />

        <ToolbarButton title="Quiz me on my notes or PDF pages" disabled={off} onClick={onQuiz}>
          <span className="whitespace-nowrap">Quiz me</span>
        </ToolbarButton>
      </div>
    </div>
  )
}
