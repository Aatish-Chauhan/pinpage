import type { JSONContent } from '@tiptap/react'

// --- Notes → Markdown (readable copy; page chips become "(p.12)") ----------------

const MARKS: Record<string, string> = { bold: '**', italic: '*', highlight: '==', strike: '~~', code: '`' }

function inline(nodes: JSONContent[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'pageChip') return `(p.${n.attrs?.page})`
      if (n.type === 'hardBreak') return '  \n'
      if (n.type !== 'text') return inline(n.content)
      let text = n.text ?? ''
      for (const m of n.marks ?? []) {
        const wrap = MARKS[m.type]
        if (wrap) text = `${wrap}${text}${wrap}`
      }
      return text
    })
    .join('')
}

// Quotes and snips imported "without page links" have no docId, so no (p.N) either.
const pageRef = (node: JSONContent) => (node.attrs?.docId == null ? '' : ` (p.${node.attrs?.page})`)

const prefixLines = (text: string, prefix: string) => text.split('\n').map((l) => `${prefix}${l}`.trimEnd()).join('\n')

function block(node: JSONContent): string {
  const kids = node.content ?? []
  switch (node.type) {
    case 'heading':
      return `${'#'.repeat(Number(node.attrs?.level) || 2)} ${inline(kids)}`
    case 'paragraph':
      return inline(kids)
    case 'definition': {
      // "term: meaning" → "**term:** meaning"
      const text = inline(kids)
      const i = text.indexOf(':')
      return i > 0 ? `**${text.slice(0, i).trim()}:** ${text.slice(i + 1).trim()}` : text
    }
    case 'bulletList':
    case 'orderedList':
      return kids
        .map((item, i) => {
          const marker = node.type === 'bulletList' ? '- ' : `${i + 1}. `
          const [first, ...rest] = (item.content ?? []).map(block)
          return [`${marker}${first ?? ''}`, ...rest.map((r) => prefixLines(r, '  '))].join('\n')
        })
        .join('\n')
    case 'blockquote':
      return prefixLines(kids.map(block).join('\n\n'), '> ')
    case 'quote':
      return `> ${node.attrs?.quote ?? ''}${pageRef(node)}`
    case 'aiSummary': {
      const label = `**AI summary · p.${node.attrs?.pageFrom}–${node.attrs?.pageTo}${node.attrs?.edited ? ' · edited' : ''}**`
      return prefixLines([label, ...kids.map(block)].join('\n\n'), '> ')
    }
    case 'snip':
      // Markdown can't hold the image; the page link lets you snip it again (the .json backup keeps it).
      return `*Snip (image not in Markdown)*${pageRef(node)}`
    case 'horizontalRule':
      return '---'
    case 'codeBlock':
      return `\`\`\`\n${inline(kids)}\n\`\`\``
    default:
      return kids.map(block).join('\n\n')
  }
}

// A hidden first line (an HTML comment, invisible in Markdown viewers) saying which PDF the
// notes belong to, so importing into a different PDF can ask what to do with the page chips.
const MARKER = /^<!--\s*ryze-study pdf:([0-9a-f]{64})(?:\s+name:(.*?))?\s*-->/

export function toMarkdown(doc: JSONContent, pdf?: { fingerprint: string; name: string }): string {
  const marker = pdf ? `<!-- ryze-study pdf:${pdf.fingerprint} name:${pdf.name.replace(/--|[\r\n]/g, ' ')} -->\n\n` : ''
  return marker + (doc.content ?? []).map(block).filter((b) => b.trim()).join('\n\n') + '\n'
}

// Which PDF a Markdown export was made from, if it says.
export function markdownSource(md: string): { fingerprint: string; name: string } | null {
  const m = md.trimStart().match(MARKER)
  return m ? { fingerprint: m[1], name: (m[2] ?? '').trim() } : null
}

// --- Markdown → notes (simple subset; "(p.12)" becomes a page chip for `docId`) ------

const INLINE = /\(p\.(\d+)\)|==([^=]+)==|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*]+)\*|_([^_]+)_/g

function parseInline(text: string, docId: string): JSONContent[] {
  const out: JSONContent[] = []
  let last = 0
  const plain = (t: string) => t && out.push({ type: 'text', text: t })
  for (const m of text.matchAll(INLINE)) {
    plain(text.slice(last, m.index))
    last = (m.index ?? 0) + m[0].length
    if (m[1]) out.push({ type: 'pageChip', attrs: { docId, page: Number(m[1]) } })
    else if (m[2]) out.push({ type: 'text', text: m[2], marks: [{ type: 'highlight' }] })
    else if (m[3]) out.push({ type: 'text', text: m[3], marks: [{ type: 'bold' }] })
    else if (m[4]) out.push({ type: 'text', text: m[4], marks: [{ type: 'strike' }] })
    else out.push({ type: 'text', text: m[5] ?? m[6], marks: [{ type: 'italic' }] })
  }
  plain(text.slice(last))
  return out
}

// Older exports wrote "*[Snip from p.5]*"; read it like the current "*Snip (…)* (p.5)".
const fixOldSnip = (text: string) =>
  text.replace(/\*?\[Snip from p\.(\d+)\]\*?/g, '*Snip (image not in Markdown)* (p.$1)')

const para = (text: string, docId: string): JSONContent => ({
  type: 'paragraph',
  content: parseInline(fixOldSnip(text), docId),
})

export function fromMarkdown(md: string, docId: string): JSONContent {
  const blocks: JSONContent[] = []
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  let i = 0
  const collect = (re: RegExp) => {
    const items: string[] = []
    while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ''))
    return items
  }

  while (i < lines.length) {
    const line = lines[i]
    let m: RegExpMatchArray | null
    if (!line.trim()) i++
    else if (line.trim().startsWith('<!--')) {
      // HTML comments (like our PDF marker) aren't notes; skip to the closing -->
      while (i < lines.length && !lines[i].includes('-->')) i++
      i++
    }
    else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
      blocks.push({ type: 'heading', attrs: { level: m[1].length }, content: parseInline(m[2], docId) })
      i++
    } else if (/^\s*[-*+]\s+/.test(line)) {
      const items = collect(/^\s*[-*+]\s+/)
      blocks.push({ type: 'bulletList', content: items.map((t) => ({ type: 'listItem', content: [para(t, docId)] })) })
    } else if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = collect(/^\s*\d+[.)]\s+/)
      blocks.push({ type: 'orderedList', content: items.map((t) => ({ type: 'listItem', content: [para(t, docId)] })) })
    } else if (/^>\s?/.test(line)) {
      // The quoted part is Markdown too (AI summaries hold lists and definitions), so parse it as such.
      const inner = fromMarkdown(collect(/^>\s?/).join('\n'), docId).content ?? []
      blocks.push({ type: 'blockquote', content: inner.length ? inner : [{ type: 'paragraph' }] })
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push({ type: 'horizontalRule' })
      i++
    } else if ((m = line.match(/^\*\*(.+?):\*\*\s*(.*)$/))) {
      blocks.push({ type: 'definition', content: parseInline(`${m[1]}: ${m[2]}`, docId) })
      i++
    } else {
      // consecutive plain lines form one paragraph
      const text: string[] = []
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|\s*[-*+]\s|\s*\d+[.)]\s|>)/.test(lines[i])) {
        text.push(lines[i++].trim())
      }
      if (text.length === 0) text.push(lines[i++].trim()) // never stall on an odd line
      blocks.push(para(text.join(' '), docId))
    }
  }
  return { type: 'doc', content: blocks.length ? blocks : [{ type: 'paragraph' }] }
}
