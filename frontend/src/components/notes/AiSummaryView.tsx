import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react'

export function AiSummaryView({ node }: NodeViewProps) {
  const { pageFrom, pageTo, edited } = node.attrs as { pageFrom: number; pageTo: number; edited: boolean }
  const pages = pageFrom === pageTo ? `p.${pageFrom}` : `p.${pageFrom}–${pageTo}`
  return (
    <NodeViewWrapper data-type="ai-summary" className="rounded-md border border-line bg-sage/10 p-4">
      <div contentEditable={false} className="mb-3 select-none font-sans text-xs text-sage">
        {edited ? 'AI summary · edited' : `AI summary · ${pages}`}
      </div>
      <NodeViewContent className="ai-summary-content" />
    </NodeViewWrapper>
  )
}
