"""Root FastAPI entrypoint for FeedbackIQ."""

import uvicorn
from backend.app import app, create_app

__all__ = ["app", "create_app"]

if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
