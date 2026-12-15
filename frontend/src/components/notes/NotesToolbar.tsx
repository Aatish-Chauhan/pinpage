import { useEditorState, type Editor } from '@tiptap/react'
import type { useDictation } from '../../hooks/useDictation'
import type { useNotesZoom } from '../../hooks/useNotesZoom'
import { ToolbarButton, ToolbarDivider } from './ToolbarButton'
import { ToolbarMore, type Tool } from './ToolbarMore'

type BlockStyle = 'paragraph' | 'h1' | 'h2' | 'h3' | 'definition'

const BLOCK_STYLES: { value: Exclude<BlockStyle, 'definition'>; label: string }[] = [
  { value: 'paragraph', label: 'Normal text' },
  { value: 'h1', label: 'Title' },
  { value: 'h2', label: 'Heading' },
  { value: 'h3', label: 'Subheading' },
]

// Word-style formatting bar for the notes editor, kept to one row.
type Props = {
  editor: Editor
  zoom: ReturnType<typeof useNotesZoom>
  dictation: ReturnType<typeof useDictation>
  onQuiz: () => void
}

export function NotesToolbar({ editor, zoom, dictation, onQuiz }: Props) {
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

  const formatTools: Tool[] = [
    { name: 'Bold', title: 'Bold (Ctrl+B)', icon: <span className="font-bold">B</span>, active: state.bold, disabled: off, run: () => chain().toggleBold().run() },
    { name: 'Italic', title: 'Italic (Ctrl+I)', icon: <span className="font-serif italic">I</span>, active: state.italic, disabled: off, run: () => chain().toggleItalic().run() },
    { name: 'Underline', title: 'Underline (Ctrl+U)', icon: <span className="underline">U</span>, active: state.underline, disabled: off, run: () => chain().toggleUnderline().run() },
    { name: 'Highlight', title: 'Highlight (Ctrl+Shift+H, or ==text==)', icon: <span className="rounded-md bg-accent/35 px-2">H</span>, active: state.highlight, disabled: off, run: () => chain().toggleHighlight().run() },
  ]
  const blockTools: Tool[] = [
    { name: 'Bulleted list', title: 'Bulleted list (Ctrl+Shift+8)', icon: '•≡', active: state.bulletList, disabled: off, run: () => chain().toggleBulletList().run() },
    { name: 'Numbered list', title: 'Numbered list (Ctrl+Shift+7)', icon: '1≡', active: state.orderedList, disabled: off, run: () => chain().toggleOrderedList().run() },
    { name: 'Quote block', title: 'Quote block (Ctrl+Shift+B, or > )', icon: '❝', active: state.blockquote, disabled: off, run: () => chain().toggleBlockquote().run() },
  ]
  const clearTool: Tool = { name: 'Clear formatting', title: 'Clear formatting', icon: <span className="line-through decoration-accent">T</span>, disabled: off, run: () => chain().unsetAllMarks().clearNodes().run() }
  const zoomOut: Tool = { name: 'Smaller text', title: 'Smaller notes text', icon: '−', disabled: !zoom.canZoomOut, run: zoom.zoomOut }
  const zoomIn: Tool = { name: 'Larger text', title: 'Larger notes text', icon: '+', disabled: !zoom.canZoomIn, run: zoom.zoomIn }

  const buttons = (tools: Tool[]) =>
    tools.map((t) => (
      <ToolbarButton key={t.name} title={t.title} active={t.active} disabled={t.disabled} onClick={t.run}>{t.icon}</ToolbarButton>
    ))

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
      {/* Container queries on the space left of the pinned group: when it gets narrow, whole groups
          fold into "⋯" (zoom first, then lists/clear, then B I U H). Undo/redo and text style always stay.
          466/676/790 px = measured width of the groups that stay visible + gaps (+ the ⋯ button). */}
      <div className="@container flex min-w-0 flex-1 items-center gap-2">
      <ToolbarButton title="Undo (Ctrl+Z)" disabled={off || !state.canUndo} onClick={() => chain().undo().run()}>↶</ToolbarButton>
      <ToolbarButton title="Redo (Ctrl+Shift+Z)" disabled={off || !state.canRedo} onClick={() => chain().redo().run()}>↷</ToolbarButton>
      <ToolbarDivider />

      <select
        aria-label="Text style"
        title="Text style"
        value={state.block}
        disabled={off}
        onChange={(e) => setBlock(e.target.value as BlockStyle)}
        className="h-8 min-w-0 shrink rounded-md border border-line bg-bg px-2 text-sm text-ink disabled:opacity-40"
      >
        {BLOCK_STYLES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
        {/* only shown while the cursor is in a definition; use the Define button to change it */}
        <option value="definition" hidden>Definition</option>
      </select>

      <div className="hidden shrink-0 items-center gap-2 @min-[466px]:flex">
        <ToolbarDivider />
        {buttons(formatTools)}
      </div>
      <div className="hidden shrink-0 items-center gap-2 @min-[676px]:flex">
        <ToolbarDivider />
        {buttons(blockTools)}
        <ToolbarDivider />
        {buttons([clearTool])}
      </div>
      <div className="hidden shrink-0 items-center gap-2 @min-[790px]:flex">
        <ToolbarDivider />
        {buttons([zoomOut])}
        <span className="shrink-0 font-sans text-sm text-muted tabular-nums">{zoom.zoom}%</span>
        {buttons([zoomIn])}
      </div>
      <ToolbarMore
        className="@min-[790px]:hidden"
        sections={[
          { name: 'Format', tools: formatTools, className: '@min-[466px]:hidden' },
          { name: 'Lists and blocks', tools: [...blockTools, clearTool], className: '@min-[676px]:hidden' },
          { name: `Notes text size · ${zoom.zoom}%`, tools: [zoomOut, zoomIn], className: '@min-[790px]:hidden' },
        ]}
      />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ToolbarDivider />
        <button
          type="button"
          onClick={dictation.toggle}
          disabled={off || !dictation.supported}
          aria-pressed={dictation.listening}
          aria-label={dictation.listening ? 'Stop voice note' : 'Voice note'}
          title={
            !dictation.supported
              ? 'Voice notes work in Chrome only, and need internet.'
              : dictation.listening
                ? 'Listening… click to stop (stops by itself after 10 s of silence)'
                : 'Voice note: speak, and the words go into your notes (Chrome, needs internet)'
          }
          className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md px-2 disabled:opacity-40 ${
            dictation.listening ? 'animate-pulse bg-accent/20 text-accent' : 'text-ink hover:bg-raised'
          }`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </button>
        {dictation.listening && (
          <button
            type="button"
            onClick={dictation.toggleCommands}
            aria-pressed={dictation.commandsOn}
            title="Voice commands: say a command on its own (new line, heading, list item, highlight that…) to format instead of typing it"
            className={`h-8 shrink-0 rounded-md border px-2 text-sm whitespace-nowrap ${
              dictation.commandsOn ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink'
            }`}
          >
            Commands {dictation.commandsOn ? 'on' : 'off'}
          </button>
        )}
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
