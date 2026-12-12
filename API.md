# API contract — v1 (final)

Frontend: Aatish · Backend: Manasa (Django)
Any change to this file needs an OK from both people before code changes.

## Basics

- Base URL (local): `http://localhost:8000`
- Frontend origin (for CORS): `http://localhost:5173`
- All requests and responses are JSON (`Content-Type: application/json`).
- No auth, no database. The LLM API key is read from `.env` and never committed.
- Django: use `django-cors-headers`, and mark these views `@csrf_exempt` (or use DRF), because the frontend sends no CSRF token.

## Who does what

| Frontend (Aatish) | Backend (Manasa) |
|---|---|
| Reads the PDF and extracts page text | Builds the prompt |
| Adds page markers `[p.41]` before each page's text | Calls the LLM |
| Checks the page range (max 40 pages) before sending | Forces the LLM to return JSON in the shapes below |
| Shows loading, errors, inserts results into notes | Validates that JSON; retries once if it's broken |

The backend never sees the PDF, the notes editor, or the local database. It only receives text and returns JSON.

---

## GET /api/health

Used by the frontend to show "AI offline" instead of failing silently.

Response `200`:
```json
{ "ok": true }
```

---

## POST /api/summarise

Summarise a page range (usually one chapter).

Request:
```json
{
  "text": "[p.40] Process scheduling decides which process runs... [p.41] Round robin gives each process a time slice...",
  "pageFrom": 40,
  "pageTo": 58,
  "subject": "Operating Systems"
}
```

| Field | Type | Rules |
|---|---|---|
| `text` | string | Required. Contains `[p.N]` markers. Max 120,000 characters. |
| `pageFrom` | int | Required, ≥ 1 |
| `pageTo` | int | Required, ≥ `pageFrom`, and `pageTo - pageFrom + 1` ≤ 40 |
| `subject` | string | Optional. May be empty. |

Response `200`:
```json
{
  "summary": "Process scheduling decides which ready process gets the CPU next. The chapter compares FCFS, SJF, priority and round robin scheduling.",
  "keyPoints": [
    { "point": "FCFS is simple but can cause the convoy effect.", "page": 42 },
    { "point": "Round robin uses a fixed time quantum; too small a quantum increases context-switch overhead.", "page": 47 }
  ]
}
```

| Field | Type | Rules |
|---|---|---|
| `summary` | string | 2–4 sentences, plain text, no markdown |
| `keyPoints` | array | 4–10 items |
| `keyPoints[].point` | string | One sentence, plain text |
| `keyPoints[].page` | int | Must be between `pageFrom` and `pageTo` |

Prompt notes (for `prompts.md`): the first and last pages may contain parts of other chapters, so summarise only the main topic. Every key point must cite the page it came from.

---

## POST /api/quiz

Two request shapes, chosen by `source`.

Request, from the PDF:
```json
{
  "source": "pdf",
  "text": "[p.40] ... [p.41] ...",
  "pageFrom": 40,
  "pageTo": 58,
  "count": 5
}
```

Request, from notes:
```json
{
  "source": "notes",
  "items": [
    { "type": "definition", "text": "Context switch: saving one process's state and loading another's.", "page": 44 },
    { "type": "highlight", "text": "Round robin is preemptive.", "page": 47 },
    { "type": "quote", "text": "A smaller quantum improves response time but adds overhead.", "page": 47 }
  ],
  "count": 5
}
```

| Field | Type | Rules |
|---|---|---|
| `source` | `"pdf"` or `"notes"` | Required |
| `text`, `pageFrom`, `pageTo` | | Same rules as `/api/summarise` (pdf only) |
| `items` | array | Notes only. 1–100 items. |
| `items[].type` | `"definition"`, `"highlight"` or `"quote"` | |
| `items[].text` | string | |
| `items[].page` | int or `null` | `null` if the note has no source page |
| `count` | int | 1–10, default 5 |

Response `200`:
```json
{
  "questions": [
    { "question": "What is a context switch?", "answer": "Saving the state of one process and loading the state of another.", "page": 44 },
    { "question": "Is round robin preemptive or non-preemptive?", "answer": "Preemptive.", "page": 47 }
  ]
}
```

| Field | Type | Rules |
|---|---|---|
| `questions` | array | Exactly `count` items if possible, never more |
| `question` | string | Plain text |
| `answer` | string | Short, 1–2 sentences |
| `page` | int or `null` | Page the question came from |

---

## Errors

Every error has the same body:
```json
{ "error": "Human-readable message", "code": "TEXT_TOO_LONG" }
```

| Status | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Missing or invalid field |
| 413 | `TEXT_TOO_LONG` | More than 40 pages or 120,000 characters |
| 502 | `LLM_FAILED` | LLM error, or invalid JSON twice in a row |
| 504 | `LLM_TIMEOUT` | LLM took more than 50 seconds |
| 429 | `RATE_LIMITED` | Provider rate limit hit |

The frontend shows `error` to the user as is, so write it for a student, not a developer.
The frontend waits at most 60 seconds.

---

## Milestones

| Step | Backend delivers |
|---|---|
| 1 | All 3 endpoints return the example responses above (hard-coded), with CORS working from `localhost:5173` |
| 2 | Validation and error responses working |
| 3 | Real LLM behind both endpoints + `prompts.md` |
