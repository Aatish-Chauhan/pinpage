import type { ImportQuestion, useNotesImport } from '../../hooks/useNotesImport'

type Props = { question: ImportQuestion; imp: ReturnType<typeof useNotesImport> }

const choice = 'w-full rounded-md border border-line bg-raised px-3 py-2 text-left text-sm text-ink hover:text-accent disabled:opacity-40'
const hint = 'block text-xs text-muted'

// The decisions an import may need: which PDF the notes belong to, and replace vs add.
export function ImportQuestionPanel({ question, imp }: Props) {
  return (
    <div role="dialog" aria-label="Import notes"
      className="absolute top-full right-0 z-50 mt-2 flex w-80 flex-col gap-3 rounded-md border border-line bg-panel p-4 text-sm text-ink">
      {question.step === 'otherPdf' ? (
        <>
          <p>
            These notes are for another PDF: <span className="font-medium">{question.backup.pdf.name || 'unnamed PDF'}</span>.
          </p>
          <button type="button" className={choice} disabled={!question.storedHere} onClick={() => imp.chooseOtherPdf(question.backup)}>
            Open that PDF
            <span className={hint}>
              {question.storedHere ? 'Import into its notes and switch to it' : "It isn't on this device. Open it with Open first, then import again."}
            </span>
          </button>
          <button type="button" className={choice} onClick={() => imp.chooseThisPdf(question.backup, true)}>
            Use this PDF
            <span className={hint}>Page chips will point at this PDF's pages (same book? good; another edition may not match)</span>
          </button>
          <button type="button" className={choice} onClick={() => imp.chooseThisPdf(question.backup, false)}>
            Import without page links
            <span className={hint}>Keeps the text, snips and quotes; removes the p.N chips</span>
          </button>
        </>
      ) : (
        <>
          <p>
            {question.otherPdfName ? `"${question.otherPdfName}" already has notes.` : 'This PDF already has notes.'} What should
            happen to them?
          </p>
          <button type="button" className={choice} onClick={() => imp.apply(question.incoming, 'append')}>
            Add to the end
            <span className={hint}>Keep the current notes and add the imported ones after them</span>
          </button>
          <button type="button" className={choice} onClick={() => imp.apply(question.incoming, 'replace')}>
            Replace
            <span className={hint}>The imported notes take the place of the current ones</span>
          </button>
        </>
      )}
      <button type="button" onClick={imp.cancel} className="self-end text-xs text-muted hover:text-ink">Cancel</button>
    </div>
  )
}
