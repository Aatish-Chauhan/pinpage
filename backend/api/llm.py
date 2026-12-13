import json
import os
import time

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

load_dotenv()

MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
TIMEOUT_MS = 50000
MAX_TOTAL_SECONDS = 45
RETRY_WAIT_SECONDS = 3
TRIES_PER_MODEL = 3

BUSY_MESSAGE = "The AI is very busy right now. Please try again in a minute."
FAILED_MESSAGE = "The AI could not answer right now. Please try again."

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
    """Ask Gemini for JSON. Retries on 503 and on broken JSON, then tries a backup model."""
    start = time.monotonic()
    last_error = LLMError(FAILED_MESSAGE, "LLM_FAILED", 502)

    for model in MODELS:
        for attempt in range(TRIES_PER_MODEL):
            if time.monotonic() - start > MAX_TOTAL_SECONDS:
                raise last_error

            try:
                response = client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json"
                    ),
                )
            except errors.APIError as e:
                print("GEMINI ERROR:", model, e.code, e)
                if e.code == 429:
                    raise LLMError(
                        "The AI is busy right now. Please wait a minute and try again.",
                        "RATE_LIMITED",
                        429,
                    )
                if e.code == 503:
                    last_error = LLMError(BUSY_MESSAGE, "LLM_FAILED", 502)
                    if attempt < TRIES_PER_MODEL - 1:
                        time.sleep(RETRY_WAIT_SECONDS)
                        continue
                    break  # go to the backup model
                last_error = LLMError(FAILED_MESSAGE, "LLM_FAILED", 502)
                break  # go to the backup model
            except Exception as e:
                print("GEMINI ERROR:", model, repr(e))
                if "timeout" in str(e).lower() or "timed out" in str(e).lower():
                    raise LLMError(
                        "The AI took too long. Please try again with fewer pages.",
                        "LLM_TIMEOUT",
                        504,
                    )
                last_error = LLMError(FAILED_MESSAGE, "LLM_FAILED", 502)
                break  # go to the backup model

            try:
                return json.loads(response.text)
            except (ValueError, TypeError):
                print("GEMINI BAD JSON:", model, (response.text or "")[:300])
                last_error = LLMError(
                    "The AI gave an unreadable answer. Please try again.",
                    "LLM_FAILED",
                    502,
                )
                if attempt == 0:
                    continue  # retry once on broken JSON
                break

    raise last_error