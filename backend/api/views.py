from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

import json
from .llm import ask_json, LLMError
from .prompts import build_summarise_prompt, build_quiz_prompt_pdf, build_quiz_prompt_notes


MAX_CHARS = 120000
MAX_PAGES = 40


def error(message, code, status):
    return JsonResponse({"error": message, "code": code}, status=status)


def read_json(request):
    
    try:
        data = json.loads(request.body)
    except (ValueError, TypeError):
        return None
    return data if isinstance(data, dict) else None

def is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def check_pdf_input(data):
    text = data.get("text")
    page_from = data.get("pageFrom")
    page_to = data.get("pageTo")

    if not isinstance(text, str) or not text.strip():
        return error("There is no text to work with. Please select pages that contain text.", "BAD_REQUEST", 400)
    if not is_int(page_from) or not is_int(page_to) or page_from < 1 or page_to < page_from:
        return error("The page range is not valid. Please check the page numbers.", "BAD_REQUEST", 400)
    if page_to - page_from + 1 > MAX_PAGES:
        return error("You selected more than 40 pages. Please choose 40 pages or fewer.", "TEXT_TOO_LONG", 413)
    if len(text) > MAX_CHARS:
        return error("These pages have too much text for the AI at once. Please choose fewer pages.", "TEXT_TOO_LONG", 413)
    return None

def check_count(data):
    count = data.get("count", 5)
    if not is_int(count) or count < 1 or count > 10:
        return error("Please choose between 1 and 10 questions.", "BAD_REQUEST", 400)
    return None


def check_notes_input(data):
    items = data.get("items")
    if not isinstance(items, list) or len(items) < 1 or len(items) > 100:
        return error("Please add between 1 and 100 notes to make a quiz.", "BAD_REQUEST", 400)
    for item in items:
        if not isinstance(item, dict):
            return error("One of your notes could not be read.", "BAD_REQUEST", 400)
        if item.get("type") not in ("definition", "highlight", "quote", "note"):
            return error("One of your notes has an unknown type.", "BAD_REQUEST", 400)
        text = item.get("text")
        if not isinstance(text, str) or not text.strip():
            return error("One of your notes is empty.", "BAD_REQUEST", 400)
        page = item.get("page")
        if page is not None and (not is_int(page) or page < 1):
            return error("One of your notes has an invalid page number.", "BAD_REQUEST", 400)
    return None

def clean_summary(data, page_from, page_to):
    if not isinstance(data, dict):
        return None
    summary = data.get("summary")
    if not isinstance(summary, str) or not summary.strip():
        return None

    key_points = []
    raw_points = data.get("keyPoints")
    if isinstance(raw_points, list):
        for item in raw_points:
            if (
                isinstance(item, dict)
                and isinstance(item.get("point"), str)
                and is_int(item.get("page"))
                and page_from <= item["page"] <= page_to
            ):
                key_points.append({"point": item["point"].strip(), "page": item["page"]})
    if not key_points:
        return None

    terms = []
    raw_terms = data.get("terms")
    if isinstance(raw_terms, list):
        for item in raw_terms:
            if (
                isinstance(item, dict)
                and isinstance(item.get("term"), str)
                and isinstance(item.get("definition"), str)
                and is_int(item.get("page"))
                and page_from <= item["page"] <= page_to
            ):
                terms.append({
                    "term": item["term"].strip(),
                    "definition": item["definition"].strip(),
                    "page": item["page"],
                })

    return {
        "summary": summary.strip(),
        "keyPoints": key_points[:10],
        "terms": terms[:8],
    }

def clean_questions(data, count, page_from=None, page_to=None):
    if not isinstance(data, dict):
        return None
    raw = data.get("questions")
    if not isinstance(raw, list):
        return None

    questions = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        question = item.get("question")
        answer = item.get("answer")
        if not isinstance(question, str) or not question.strip():
            continue
        if not isinstance(answer, str) or not answer.strip():
            continue
        page = item.get("page")
        if not is_int(page) or page < 1:
            page = None
        elif page_from is not None and not (page_from <= page <= page_to):
            page = None
        questions.append({
            "question": question.strip(),
            "answer": answer.strip(),
            "page": page,
        })

    if not questions:
        return None
    return questions[:count]

@csrf_exempt
@require_GET
def health(request):
    return JsonResponse({"ok": True})


@csrf_exempt
@require_POST
def summarise(request):
    data = read_json(request)
    if data is None:
        return error("Something went wrong with the request. Please try again.", "BAD_REQUEST", 400)

    problem = check_pdf_input(data)
    if problem:
        return problem

    subject = data.get("subject")
    if not isinstance(subject, str):
        subject = ""

    prompt = build_summarise_prompt(data["text"], data["pageFrom"], data["pageTo"], subject.strip())
    try:
        answer = ask_json(prompt)
    except LLMError as e:
        return error(e.message, e.code, e.status)

    result = clean_summary(answer, data["pageFrom"], data["pageTo"])
    if result is None:
        return error("The AI gave an answer we could not use. Please try again.", "LLM_FAILED", 502)
    return JsonResponse(result)

@csrf_exempt
@require_POST
def quiz(request):
    data = read_json(request)
    if data is None:
        return error("Something went wrong with the request. Please try again.", "BAD_REQUEST", 400)

    source = data.get("source")
    if source == "pdf":
        problem = check_pdf_input(data)
    elif source == "notes":
        problem = check_notes_input(data)
    else:
        return error("Please choose where to make the quiz from: the PDF or your notes.", "BAD_REQUEST", 400)
    if problem:
        return problem

    problem = check_count(data)
    if problem:
        return problem
    count = data.get("count", 5)

    if source == "pdf":
        page_from, page_to = data["pageFrom"], data["pageTo"]
        prompt = build_quiz_prompt_pdf(data["text"], page_from, page_to, count)
    else:
        page_from, page_to = None, None
        prompt = build_quiz_prompt_notes(data["items"], count)

    try:
        answer = ask_json(prompt)
    except LLMError as e:
        return error(e.message, e.code, e.status)

    questions = clean_questions(answer, count, page_from, page_to)
    if questions is None:
        return error("The AI gave an answer we could not use. Please try again.", "LLM_FAILED", 502)
    return JsonResponse({"questions": questions})