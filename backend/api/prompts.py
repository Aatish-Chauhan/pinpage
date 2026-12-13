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