from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config.settings import settings
from backend.database.models import init_db
from backend.database.operations import ping_database
from backend.integrations.groq_client import groq_client
from backend.integrations.hindsight_memory import hindsight_memory
from backend.routes import (
    action_routes,
    analysis_routes,
    auth_routes,
    dashboard_routes,
    historical_routes,
    issue_routes,
    memory_routes,
    sentiment_routes,
    trend_routes,
    upload_routes,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth_routes.router)
    app.include_router(upload_routes.router)
    app.include_router(dashboard_routes.router)
    app.include_router(analysis_routes.router)
    app.include_router(sentiment_routes.router)
    app.include_router(issue_routes.router)
    app.include_router(historical_routes.router)
    app.include_router(trend_routes.router)
    app.include_router(action_routes.router)
    app.include_router(memory_routes.router)

    @app.get("/api/health", tags=["Health"])
    def health_check():
        return {
            "status": "ok",
            "database": ping_database(),
            "groq": groq_client.get_status(),
            "hindsight": hindsight_memory.get_status(),
        }

    return app


app = create_app()
