import { fakeHealth, fakeQuiz, fakeSummarise } from './fake'
import type {
  ApiError,
  HealthResponse,
  QuizRequest,
  QuizResponse,
  SummariseRequest,
  SummariseResponse,
} from './types'

const USE_FAKE = import.meta.env.VITE_FAKE_API === 'true'
export const IS_FAKE_API = USE_FAKE // so the UI can say "demo data"
const BASE_URL = import.meta.env.VITE_API_URL
const TIMEOUT_MS = 60_000 // API.md: the frontend waits at most 60 s
const FAKE_DELAY_MS = 800

export const OFFLINE_ERROR: ApiError = {
  error: 'AI is offline right now. Your notes are safe.',
  code: 'OFFLINE',
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiError).error === 'string' &&
    typeof (value as ApiError).code === 'string'
  )
}

function fake<T>(data: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), FAKE_DELAY_MS))
}

// Never throws: every failure comes back as an ApiError.
async function request<T>(path: string, init?: RequestInit): Promise<T | ApiError> {
  if (!BASE_URL) {
    console.error('VITE_API_URL is not set')
    return OFFLINE_ERROR
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
    })
    const body: unknown = await res.json().catch(() => null)
    if (res.ok && body !== null) return body as T
    // Backend error bodies are written for students, so show them as is.
    if (isApiError(body)) return body
    return OFFLINE_ERROR // e.g. a Django HTML error page
  } catch {
    return OFFLINE_ERROR // network failure or timeout (abort)
  } finally {
    clearTimeout(timer)
  }
}

export function health(): Promise<HealthResponse | ApiError> {
  if (USE_FAKE) return fake(fakeHealth)
  return request<HealthResponse>('/api/health')
}

export function summarise(req: SummariseRequest): Promise<SummariseResponse | ApiError> {
  if (USE_FAKE) return fake(fakeSummarise)
  return request<SummariseResponse>('/api/summarise', { method: 'POST', body: JSON.stringify(req) })
}

export function quiz(req: QuizRequest): Promise<QuizResponse | ApiError> {
  if (USE_FAKE) return fake(fakeQuiz)
  return request<QuizResponse>('/api/quiz', { method: 'POST', body: JSON.stringify(req) })
}
