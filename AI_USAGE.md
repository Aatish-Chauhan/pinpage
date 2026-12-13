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