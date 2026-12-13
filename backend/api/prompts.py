def build_summarise_prompt(text, page_from, page_to, subject):
    subject_line = f"Subject: {subject}\n" if subject else ""
    return f"""You are a study assistant helping a student revise from a textbook.
{subject_line}The text below comes from pages {page_from} to {page_to}. Each page starts with a marker like [p.41].

Summarise ONLY the main topic of this section. The first and last pages may contain parts of other chapters, so ignore those parts.

Return ONLY valid JSON in exactly this shape:
{{
  "summary": "2 to 4 sentences, plain text",
  "keyPoints": [{{"point": "one sentence", "page": 42}}],
  "terms": [{{"term": "a few words", "definition": "one sentence", "page": 44}}]
}}

Rules:
- Use plain text only. No markdown, no asterisks, no bullet symbols.
- keyPoints: 4 to 10 items. Each point is one sentence.
- terms: 0 to 8 items. Only include terms that the text actually defines. Never invent a definition. If nothing is defined, use an empty list [].
- Every "page" must be a whole number taken from the [p.N] markers, between {page_from} and {page_to}.
- Use simple language a student can understand. Do not add facts that are not in the text.

TEXT:
{text}
"""



def build_quiz_prompt_pdf(text, page_from, page_to, count):
    return f"""You are a study assistant making flashcards for a student.
The text below comes from pages {page_from} to {page_to}. Each page starts with a marker like [p.41].

Make {count} flashcards from the main topic. Return ONLY valid JSON in exactly this shape:
{{
  "questions": [{{"question": "plain text", "answer": "1 to 2 short sentences", "page": 42}}]
}}

Rules:
- Make exactly {count} flashcards if the text allows it. Never make more than {count}.
- Plain text only. No markdown.
- Each flashcard tests one idea that the text explains.
- "page" must be a whole number taken from the [p.N] markers, between {page_from} and {page_to}.
- Do not add facts that are not in the text.

TEXT:
{text}
"""


def build_quiz_prompt_notes(items, count):
    lines = []
    for number, item in enumerate(items, start=1):
        page = item.get("page")
        page_text = f"page {page}" if page is not None else "no page"
        lines.append(f"{number}. ({item['type']}, {page_text}) {item['text']}")
    notes = "\n".join(lines)
    return f"""You are a study assistant making flashcards from a student's own notes.
Each note is numbered and shows its type and page.

Make {count} flashcards from these notes. Return ONLY valid JSON in exactly this shape:
{{
  "questions": [{{"question": "plain text", "answer": "1 to 2 short sentences", "page": 44}}]
}}

Rules:
- Make exactly {count} flashcards if the notes allow it. Never make more than {count}.
- Plain text only. No markdown.
- Use only what is in the notes. Do not add outside facts.
- "page" is the page of the note the flashcard came from. If that note has no page, use null.

NOTES:
{notes}
"""