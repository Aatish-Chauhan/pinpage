import type { Editor } from '@tiptap/react'

// What a command may need besides the editor.
export type CommandContext = {
  lastRange: { from: number; to: number } | null // the last dictated phrase
  stop: () => void
}

type VoiceCommand = {
  label: string // shown in the cheat sheet and the "✓" confirmation
  say: string // the main phrase, shown in the cheat sheet
  phrases: string[] // everything Chrome might hear for it (lower case, no punctuation)
  run: (editor: Editor, ctx: CommandContext) => void
}

export const VOICE_COMMANDS: VoiceCommand[] = [
  {
    label: 'New line', say: 'new line', phrases: ['new line', 'next line', 'newline', 'new paragraph'],
    run: (e) => { e.commands.keyboardShortcut('Enter') }, // same as pressing Enter (next list item inside a list)
  },
  {
    label: 'Title', say: 'title', phrases: ['title'],
    run: (e) => { e.chain().setHeading({ level: 1 }).run() },
  },
  {
    label: 'Heading', say: 'heading', phrases: ['heading', 'hedding', 'header'],
    run: (e) => { e.chain().setHeading({ level: 2 }).run() },
  },
  {
    label: 'Subheading', say: 'subheading', phrases: ['subheading', 'sub heading', 'sub-heading', 'subhead'],
    run: (e) => { e.chain().setHeading({ level: 3 }).run() },
  },
  {
    label: 'Normal text', say: 'normal text', phrases: ['normal text', 'normal', 'paragraph', 'plain text'],
    run: (e) => { e.chain().setParagraph().run() },
  },
  {
    label: 'Definition', say: 'definition', phrases: ['definition', 'define'],
    run: (e) => { if (!e.isActive('definition')) e.chain().setNode('definition').run() },
  },
  {
    label: 'List item', say: 'list item', phrases: ['list item', 'bullet', 'bullet point', 'list'],
    // Already in a list → start the next item; otherwise turn this line into a bullet.
    run: (e) => {
      if (e.isActive('bulletList')) e.commands.keyboardShortcut('Enter')
      else e.chain().toggleBulletList().run()
    },
  },
  {
    label: 'Highlight', say: 'highlight that', phrases: ['highlight that', 'highlight this', 'highlight it', 'highlight'],
    run: (e, ctx) => {
      const r = ctx.lastRange
      if (!r || r.to > e.state.doc.content.size) return
      e.chain().setTextSelection(r).setHighlight().setTextSelection(r.to).run()
    },
  },
  {
    label: 'Undo', say: 'undo that', phrases: ['undo that', 'undo'],
    run: (e) => { e.chain().undo().run() },
  },
  {
    label: 'Stop', say: 'stop listening', phrases: ['stop listening', 'stop dictation', 'stop'],
    run: (_e, ctx) => ctx.stop(),
  },
]

const normalise = (text: string) => text.toLowerCase().replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ').trim()

// Only a phrase that is *just* a command counts, so normal sentences are never treated as commands.
export function matchCommand(text: string): VoiceCommand | null {
  const said = normalise(text)
  return VOICE_COMMANDS.find((c) => c.phrases.includes(said)) ?? null
}
