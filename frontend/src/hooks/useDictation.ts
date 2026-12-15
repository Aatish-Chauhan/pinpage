import type { Editor } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { setDictationPreview } from '../components/notes/DictationPreview'
import { matchCommand } from '../lib/voiceCommands'
import { useAppStore } from '../store/useAppStore'

// TypeScript's DOM types have the speech events but not the recogniser itself, so describe what we use.
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: SpeechRecognitionEvent) => void) | null
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

const speechWindow = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
const Ctor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition

const SILENCE_MS = 10_000
const COMMANDS_KEY = 'pinpage.dictation.commands'

function loadCommandsOn(): boolean {
  try {
    return localStorage.getItem(COMMANDS_KEY) === 'on'
  } catch {
    return false
  }
}

const ERRORS: Partial<Record<string, string>> = {
  'not-allowed': "Microphone access is blocked. Allow it in the browser's site settings to use voice notes.",
  'service-not-allowed': "Microphone access is blocked. Allow it in the browser's site settings to use voice notes.",
  'audio-capture': 'No microphone was found.',
  network: 'Voice notes need internet. Check your connection and try again.',
}

// Browser dictation (Chrome's Web Speech API) into the notes: final words go in at the cursor,
// then one page chip for the PDF page that was open when dictation started.
export function useDictation(editor: Editor, ready: boolean, docId: string | null) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)
  const silence = useRef<number | undefined>(undefined)
  const startPage = useRef(1)
  const inserted = useRef(false)
  const lastRange = useRef<{ from: number; to: number } | null>(null) // for "highlight that"
  // Voice commands are opt-in; a ref too, because the speech callbacks outlive renders.
  const [commandsOn, setCommandsOn] = useState(loadCommandsOn)
  const commandsRef = useRef(commandsOn)
  const [heard, setHeard] = useState<string | null>(null) // last command, shown briefly as "✓ Heading"
  const heardTimer = useRef<number | undefined>(undefined)

  const toggleCommands = () => {
    const next = !commandsRef.current
    commandsRef.current = next
    setCommandsOn(next)
    try {
      localStorage.setItem(COMMANDS_KEY, next ? 'on' : 'off')
    } catch {
      // not remembered; fine
    }
  }

  const insertText = useCallback(
    (text: string) => {
      const { from } = editor.state.selection
      const before = from > 1 ? editor.state.doc.textBetween(from - 1, from, '\n', ' ') : ''
      const prefix = before && !/\s/.test(before) ? ' ' : ''
      editor.chain().insertContent({ type: 'text', text: prefix + text }).run()
      const to = editor.state.selection.from
      lastRange.current = { from: to - text.length, to }
      inserted.current = true
    },
    [editor],
  )

  const stop = useCallback(() => rec.current?.stop(), [])

  const start = useCallback(() => {
    if (!Ctor || !ready || !docId) return
    const r = new Ctor()
    r.lang = 'en-IN'
    r.continuous = true
    r.interimResults = true
    startPage.current = useAppStore.getState().currentPage
    inserted.current = false

    const armSilenceTimer = () => {
      window.clearTimeout(silence.current)
      silence.current = window.setTimeout(() => r.stop(), SILENCE_MS)
    }

    r.onresult = (e) => {
      armSilenceTimer()
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim()
        if (!text) continue
        if (!e.results[i].isFinal) {
          interim += `${text} `
          continue
        }
        const command = commandsRef.current ? matchCommand(text) : null
        if (!command) {
          insertText(text)
          continue
        }
        command.run(editor, { lastRange: lastRange.current, stop: () => r.stop() })
        setHeard(command.label)
        window.clearTimeout(heardTimer.current)
        heardTimer.current = window.setTimeout(() => setHeard(null), 2000)
      }
      setDictationPreview(editor, interim.trim())
    }
    r.onerror = (e) => {
      const message = ERRORS[e.error]
      if (message) setError(message)
    }
    // Fires after stop(), after an error, and when Chrome ends the session by itself.
    r.onend = () => {
      window.clearTimeout(silence.current)
      setDictationPreview(editor, '')
      if (inserted.current && !editor.isDestroyed) {
        editor
          .chain()
          .insertContent([{ type: 'text', text: ' ' }, { type: 'pageChip', attrs: { docId, page: startPage.current } }])
          .run()
      }
      rec.current = null
      setListening(false)
    }

    setError(null)
    lastRange.current = null
    rec.current = r
    r.start()
    armSilenceTimer()
    setListening(true)
  }, [docId, editor, insertText, ready])

  // Switching PDF (or leaving the page) cancels dictation, so words never land in another document's notes.
  useEffect(() => {
    return () => {
      const r = rec.current
      if (!r) return
      r.onresult = null
      r.onend = null
      r.abort()
      rec.current = null
      window.clearTimeout(silence.current)
      setListening(false)
      if (!editor.isDestroyed) setDictationPreview(editor, '')
    }
  }, [docId, editor])

  const toggle = () => (listening ? stop() : start())

  return { supported: Ctor !== undefined, listening, error, toggle, commandsOn, toggleCommands, heard }
}
