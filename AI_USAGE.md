# AI Usage Disclosure

## AI inside the app
- Gemini 3.5 Flash Lite (Google) is called from the Django backend.
- It is used for 2 features: AI summary (`/api/summarise`) and flashcard quiz (`/api/quiz`).
- The exact prompts are in `backend/api/prompts.md`.
- The API key is kept in a `.env` file and is never pushed to GitHub.
- The backend checks every AI answer and removes anything that does not match API.md.

## AI used while building (backend)
- Claude (Anthropic) was used as a coding helper for the Django backend: setup, validation, error handling, the Gemini connection and the prompts.
- All code was run and tested by me (Manasa) with PowerShell requests before pushing.

## What I did myself
- Set up the Django project and Git branches
- Tested every endpoint, including the error cases
- Fixed errors and checked the final output

## Notes
- AI answers can be wrong, so students should check important points in their own PDF. Page numbers in the answers help with this.

## AI used while building (frontend)
- Claude (Anthropic) was used as a coding helper for the React frontend: the PDF viewer, the notes editor and its custom blocks (quotes, snips, page links, AI summary), the API client, the quiz and timer screens, the Progress page, and layout and colour changes.
- All code was run and tested by me (Aatish) in the browser, with type checks (`npm run build`) after every step, before pushing.

## What I did myself (frontend)
- Set up the Vite project and the main Git repo
- Planned the features and wrote the API contract (`API.md`) with Manasa
- Tested every feature, including how they work together with the real backend
- Fixed errors and checked the final output

## Notes (frontend)
- This is a first version, so some layout or feature bugs may remain. I'm testing it and fixing anything I find.
- Notes, PDFs and progress are saved only in the browser on your device. Only page text and note text are sent to the backend, for summaries and quizzes.