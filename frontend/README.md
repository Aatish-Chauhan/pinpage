# Study app: frontend (React UI)

The browser app: a PDF reader beside a notes editor, with AI summaries and quizzes, a focus timer and a progress page.
Built with React, TypeScript and Vite. Notes, PDFs and sessions are saved in your browser (IndexedDB); only page text is sent to the backend, for AI features.

## Requirements

- Node.js 20 or newer (developed on Node 24), with npm
- A Chromium-based browser or Firefox
- Optional: the backend in `../backend` running, for real AI summaries and quizzes. Without it, use the fake API (below).

## Run it

From this `frontend/` folder:

```bash
npm install
cp .env.example .env   # then edit .env (see below)
npm run dev
```

Open http://localhost:5173.

## Settings (`.env`)

| Variable | What it does |
|---|---|
| `VITE_API_URL` | Address of the backend, e.g. `http://localhost:8000` |
| `VITE_FAKE_API` | `true` = use built-in example responses, no backend needed. Anything else = call the real backend. |

Restart `npm run dev` after changing `.env`.

**No backend?** Set `VITE_FAKE_API=true`. Summaries and quizzes return fixed example data; everything else works normally.

**With the backend:** start it first (see the backend's instructions), set `VITE_FAKE_API=false` and `VITE_API_URL` to its address. The backend must allow the origin `http://localhost:5173` (CORS). If it's down, the app keeps working and shows "AI is offline right now. Your notes are safe."

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks (`tsc`) and builds the production files into `dist/` |
| `npm run preview` | Serves the built `dist/` locally to check the production build |
| `npm run lint` | Runs ESLint |

## Quick tour

1. **Open** a PDF (top-left of the PDF pane). It reopens at the same page next time.
2. Select text in the PDF to add it to your notes as a heading, text, list, definition, highlight or quote. **Snip** copies a region as an image.
3. **Summarise** a page range, or **Quiz me** on your notes or PDF pages.
4. Start the **focus timer** (top-left), then see your time and chapters on **Progress**.
5. The sun/moon button (top-right) switches light and dark mode.

## Troubleshooting

- **AI always says it's offline:** check `VITE_API_URL`, that the backend is running, and that it allows CORS from `http://localhost:5173`. Restart `npm run dev` after editing `.env`.
- **Start fresh:** your data lives in the browser's IndexedDB (database `ryze-study`). Clear it in DevTools → Application → Storage.
