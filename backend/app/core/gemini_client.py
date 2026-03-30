from app.core.config import settings


def call_gemini(prompt: str, model: str = "gemini-2.0-flash") -> str:
    """Send a prompt to Gemini and return the text response.
    """
    try:
        from google import genai

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(model=model, contents=prompt)
        return response.text or ""
    except Exception as exc:
        raise RuntimeError(
            "Gemini SDK is not available. Install `google-genai` in the "
            "Python environment running uvicorn."
        ) from exc
