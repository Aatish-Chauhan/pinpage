// Mirrors API.md (repo root). Keep in sync with it; API.md wins.

export type HealthResponse = { ok: boolean }

export type SummariseRequest = {
  text: string // contains [p.N] markers, max 120,000 chars
  pageFrom: number
  pageTo: number // pageTo - pageFrom + 1 <= 40
  subject?: string
}

export type KeyPoint = { point: string; page: number }

// Proposed addition to API.md, not agreed yet, hence optional.
export type Term = { term: string; definition: string; page: number }

export type SummariseResponse = {
  summary: string
  keyPoints: KeyPoint[]
  terms?: Term[]
}

export type QuizItem = {
  // "note" is a proposed addition to API.md (plain note text), not agreed yet.
  type: 'definition' | 'highlight' | 'quote' | 'note'
  text: string
  page: number | null
}

export type QuizPdfRequest = {
  source: 'pdf'
  text: string
  pageFrom: number
  pageTo: number
  count?: number // 1–10, backend default 5
}

export type QuizNotesRequest = {
  source: 'notes'
  items: QuizItem[] // 1–100
  count?: number
}

export type QuizRequest = QuizPdfRequest | QuizNotesRequest

export type QuizQuestion = { question: string; answer: string; page: number | null }

export type QuizResponse = { questions: QuizQuestion[] }

// OFFLINE is frontend-only: network failure, timeout, or an unreadable response.
export type ErrorCode =
  | 'BAD_REQUEST'
  | 'TEXT_TOO_LONG'
  | 'LLM_FAILED'
  | 'LLM_TIMEOUT'
  | 'RATE_LIMITED'
  | 'OFFLINE'

export type ApiError = { error: string; code: ErrorCode }
