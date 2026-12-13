import json
import os

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

load_dotenv()

MODEL = "gemini-3.5-flash-lite"
TIMEOUT_MS = 50000

client = genai.Client(
    api_key=os.environ.get("GEMINI_API_KEY"),
    http_options=types.HttpOptions(timeout=TIMEOUT_MS),
)


class LLMError(Exception):
    def __init__(self, message, code, status):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status = status


def ask_json(prompt):
    """Ask Gemini for JSON. Retries once if the JSON is broken."""
    for attempt in range(2):
        try:
            response = client.models.generate_content(
                model=MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json"
                ),
            )
        except errors.APIError as e:
            print("GEMINI ERROR:", e.code, e)
            if e.code == 429:
                raise LLMError(
                    "The AI is busy right now. Please wait a minute and try again.",
                    "RATE_LIMITED",
                    429,
                )
            raise LLMError(
                "The AI could not answer right now. Please try again.",
                "LLM_FAILED",
                502,
            )
        except Exception as e:
            print("GEMINI ERROR:", repr(e))
            if "timeout" in str(e).lower() or "timed out" in str(e).lower():
                raise LLMError(
                    "The AI took too long. Please try again with fewer pages.",
                    "LLM_TIMEOUT",
                    504,
                )
            raise LLMError(
                "The AI could not answer right now. Please try again.",
                "LLM_FAILED",
                502,
            )

        try:
            return json.loads(response.text)
        except (ValueError, TypeError):
            print("GEMINI BAD JSON:", response.text[:300])
            continue

    raise LLMError(
        "The AI gave an unreadable answer. Please try again.",
        "LLM_FAILED",
        502,
    )