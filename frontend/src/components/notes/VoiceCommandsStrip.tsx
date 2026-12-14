import { VOICE_COMMANDS } from '../../lib/voiceCommands'

type Props = { commandsOn: boolean; heard: string | null }

// Shown under the notes toolbar while dictating: what you can say, and a "✓" when a command was heard.
export function VoiceCommandsStrip({ commandsOn, heard }: Props) {
  return (
    <div className="flex items-center gap-3 border-b border-line bg-panel px-3 py-2 font-sans text-xs" aria-live="polite">
      {commandsOn ? (
        <>
          <span className="shrink-0 text-muted">Say:</span>
          <ul className="flex min-w-0 flex-1 flex-wrap gap-2">
            {VOICE_COMMANDS.map((c) => (
              <li key={c.say} className="rounded-md border border-line px-2 text-ink">{c.say}</li>
            ))}
          </ul>
          <span className="shrink-0 text-muted">Pause before and after.</span>
        </>
      ) : (
        <span className="flex-1 text-muted">Listening… everything you say is typed. Turn on Commands to format by voice.</span>
      )}
      {heard && <span className="shrink-0 rounded-md bg-sage/20 px-2 text-sage">✓ {heard}</span>}
    </div>
  )
}
