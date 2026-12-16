<p align="center">
  <img src="frontend/public/logo.png" alt="PinPage logo: an open book with a pin in it" width="120">
</p>

<h1 align="center">PinPage</h1>
<p align="center"><em>Notes that remember their page.</em></p>

PinPage is a calm place to study from PDFs. Your PDF and your notes sit side by side, every note links back to the page it came from, AI summarises and quizzes you from those pages, and a focus timer reminds you to take real breaks. Everything stays in your browser.

Built for **Ryze Hacks 2026**, Theme 03: Student Wellbeing and Productivity.

## The problem

Studying from PDFs means switching between windows, copying lines by hand, and losing track of which page a note came from. Add exams and long hours on screen, and stress builds up before you notice. Most of the effort goes into *how* to take notes, not *what* to learn.

## What PinPage does

- **1-click structured capture:** select text in the PDF and add it to your notes as a heading, definition, quote, highlight or list item, already formatted.
- **Page chips:** every note gets a `p.12` chip. Click it and the PDF jumps back to the source.
- **Snip:** drag a box over a diagram to put it in your notes as an image, linked to its page.
- **AI summary you can check:** summarise a page range. Every key point links to its page, and the summary is yours to edit; once you change it, it's marked "edited".
- **Quiz me:** flashcards from your own notes or from PDF pages, each linked to its page. Export them to Anki.
- **Focus timer with real breaks:** focus sessions per subject, then a break screen that asks you to stand up, stretch and rest your eyes.
- **Progress:** focus time per day and week, streaks, and a card per subject with study time, quiz scores, a "Needs review" tag and a chapter checklist.
- **Your data, your device:** no account. Recent PDFs reopen at the page you left. Export notes as Markdown or a full backup, and import them again.
- **Voice notes** (Chrome only): dictate into your notes, with optional voice commands like "heading" or "new line".

## How it works

```
Browser (React)                                   Backend (Django)
┌───────────────────────┬──────────────────────┐   ┌───────────────────────┐
│ PDF pane (react-pdf)  │ Notes pane (TipTap)  │   │ /api/summarise        │
│ select · snip · pages │ chips · quotes · AI  │──▶│ /api/quiz             │──▶ Gemini
└──────────┬────────────┴──────────┬───────────┘   │ /api/health           │
           └──── Zustand store ────┘               └───────────────────────┘
                 IndexedDB (Dexie): PDFs, notes, snips, sessions, quizzes
```

- The PDF pane and the notes pane never import each other; a small Zustand store is the only bridge (current page, jump to page, insert into notes).
- Notes, PDFs, snip images, focus sessions and quiz results are stored in IndexedDB with Dexie. Nothing is stored on a server.
- For AI features, the frontend sends the text of the chosen pages, with page numbers, to the backend. The backend asks Gemini for a summary or flashcards, checks the answer against the API contract and returns points tagged with their page.
- The API contract was written first ([API.md](API.md)). The frontend can run on a built-in fake API that returns the contract's examples, so it works without the backend.
- If the backend is down, the app keeps working and shows "AI is offline right now. Your notes are safe."

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router |
| PDF | react-pdf (pdf.js) |
| Notes editor | TipTap v3, with custom nodes for page chips, quotes, snips, definitions and AI summaries |
| Storage and state | Dexie (IndexedDB), Zustand |
| Layout | react-resizable-panels |
| Backend | Python, Django, django-cors-headers |
| AI | Google Gemini (Gemini 3.5 Flash Lite, with a fallback model) via the `google-genai` SDK |
| Voice | Web Speech API (Chrome) |

## Run it locally

You need **Node.js 20+** and **Python 3.12+**. A Gemini API key is only needed for real AI answers.

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate    macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env` with your key (get one at [Google AI Studio](https://aistudio.google.com/)):

```
GEMINI_API_KEY=your-key-here
```

Then start it from the `backend/` folder:

```bash
python manage.py runserver
```

It runs at `http://localhost:8000` and allows requests from `http://localhost:5173`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

In `frontend/.env`:

| Variable | What it does |
|---|---|
| `VITE_API_URL` | The backend's address, e.g. `http://localhost:8000` |
| `VITE_FAKE_API` | `true` = built-in example answers, no backend needed. `false` = call the real backend. |

**Just want to try it?** Skip the backend and set `VITE_FAKE_API=true`. Summaries and quizzes return fixed example data; everything else works normally.

**Need a PDF to test with?** Open [demo/philosophy-ch2-excerpt.pdf](demo/philosophy-ch2-excerpt.pdf), the 12-page excerpt used in the demo video (credit below).

More detail: [frontend/README.md](frontend/README.md).

## Privacy

- Notes, PDFs, snips and progress stay in your browser (IndexedDB). There is no account and nothing is uploaded to a server.
- Page text (or note text, for "Quiz me on my notes") is sent to the backend, and from there to Google Gemini, **only** when you ask for a summary or a quiz.
- Voice notes use Chrome's online speech service, so your audio goes to Google while you dictate.
- The Gemini API key stays in the backend's `.env` file and is never in the repo.

## AI usage

- **Inside the app:** Google Gemini writes summaries and flashcards. The prompts are in [backend/api/prompts.md](backend/api/prompts.md). AI answers can be wrong, which is why every point links to its page so you can check it.
- **While building:** we used Claude (Anthropic) as a coding helper. All code was run, tested and checked by us before pushing.

Full details: [AI_USAGE.md](AI_USAGE.md).

## Limitations

- Data lives in one browser. Use export/backup to move notes between browsers or devices.
- Scanned PDFs (images only) have no text for the AI to read; use Snip for those pages.
- Voice notes work in Chrome only and need internet.
- This is a first version, built in a hackathon; some bugs may remain.

## What's next

- **Mood check-in** after each focus session, with a gentle nudge toward shorter sessions when stress keeps showing up.
- **Pomodoro cycles**, gentle healthy-habit stats, and a floating timer window.
- **Chapters linked to PDF pages**, with exam dates and a list of missed quiz questions to revise.
- **Notebooks that span several PDFs**, and offline voice notes with an on-device Whisper model.

## Team

- **Aatish Chauhan:** frontend (React app, notes editor, PDF features, Progress, design)
- **Manasa:** backend (Django API, Gemini integration, prompts, validation)

## Credits

- Fonts: [Inter](https://fonts.google.com/specimen/Inter) and [Newsreader](https://fonts.google.com/specimen/Newsreader) (Google Fonts, SIL Open Font License)
- Demo PDF: excerpt (Chapter 2, sections 2.1–2.2) from [Introduction to Philosophy](https://openstax.org/details/books/introduction-philosophy) by Nathan Smith et al., OpenStax, licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Access for free at openstax.org.
