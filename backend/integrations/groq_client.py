"""Groq API client wrapper with structured JSON parsing and rate-limit retries."""

import json
import time
from typing import Any

from groq import APIConnectionError, APIError, Groq, RateLimitError

from backend.config.settings import settings


class GroqServiceError(RuntimeError):
    """Raised when Groq API is unconfigured, unavailable, or returns invalid output."""


class GroqClientWrapper:
    """Wrapper around the official Groq Python SDK."""

    def __init__(self) -> None:
        self.api_key = settings.GROQ_API_KEY
        self.model = settings.GROQ_MODEL

    def refresh_config(self) -> None:
        self.api_key = settings.GROQ_API_KEY
        self.model = settings.GROQ_MODEL

    def is_configured(self) -> bool:
        self.refresh_config()
        return bool(self.api_key)

    def get_status(self) -> dict[str, Any]:
        configured = self.is_configured()
        return {
            "configured": configured,
            "model": self.model,
            "message": (
                f"Groq API configured ({self.model})"
                if configured
                else "GROQ_API_KEY is not set in .env"
            ),
        }

    def chat_json(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.2,
        max_retries: int = 3,
    ) -> dict[str, Any]:
        """Execute a Groq chat completion expecting a valid JSON object."""
        if not self.is_configured():
            raise GroqServiceError(
                "GROQ_API_KEY is missing in .env. Please add your Groq API key to run AI analysis."
            )

        client = Groq(api_key=self.api_key)
        last_error: Exception | None = None

        for attempt in range(max_retries):
            try:
                completion = client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=temperature,
                    response_format={"type": "json_object"},
                )
                content = completion.choices[0].message.content or ""
                parsed = json.loads(content)
                if not isinstance(parsed, dict):
                    raise GroqServiceError("Groq returned JSON that is not an object.")
                return parsed
            except RateLimitError as exc:
                last_error = exc
                time.sleep(min(2 ** attempt, 8))
            except (APIConnectionError, APIError) as exc:
                last_error = exc
                if attempt < max_retries - 1:
                    time.sleep(1.5 * (attempt + 1))
                else:
                    raise GroqServiceError(f"Groq API error: {exc}") from exc
            except json.JSONDecodeError as exc:
                last_error = exc
                if attempt == max_retries - 1:
                    raise GroqServiceError(f"Groq returned invalid JSON: {exc}") from exc

        raise GroqServiceError(f"Groq request failed after retries: {last_error}")

    def chat_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.3,
    ) -> str:
        """Execute a Groq chat completion returning plain text."""
        if not self.is_configured():
            raise GroqServiceError("GROQ_API_KEY is missing in .env.")

        client = Groq(api_key=self.api_key)
        try:
            completion = client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=temperature,
            )
            return (completion.choices[0].message.content or "").strip()
        except (RateLimitError, APIConnectionError, APIError) as exc:
            raise GroqServiceError(f"Groq API error: {exc}") from exc


groq_client = GroqClientWrapper()
