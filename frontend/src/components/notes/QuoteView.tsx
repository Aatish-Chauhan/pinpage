import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { PageChipButton } from './PageChipButton'

export function QuoteView({ node }: NodeViewProps) {
  const { docId, page, quote } = node.attrs as { docId: string | null; page: number; quote: string }
  return (
    <NodeViewWrapper className="border-l-2 border-accent pl-4 font-serif" data-type="quote">
      “{quote}” {docId !== null && <PageChipButton docId={docId} page={page} />}
    </NodeViewWrapper>
  )
}
