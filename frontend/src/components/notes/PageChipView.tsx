import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { PageChipButton } from './PageChipButton'

export function PageChipView({ node }: NodeViewProps) {
  const { docId, page } = node.attrs as { docId: string | null; page: number }
  return (
    <NodeViewWrapper as="span">
      <PageChipButton docId={docId} page={page} />
    </NodeViewWrapper>
  )
}
