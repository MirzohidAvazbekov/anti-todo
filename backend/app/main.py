from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse

from app.api.tasks import router as tasks_router
from app.core.config import settings
from app.db.database import init_db
from app.scheduler.lifecycle import start_bot_polling, start_scheduler, stop_scheduler


logging.basicConfig(
    level=settings.log_level,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting backend lifespan")
    await init_db()
    start_scheduler()
    await start_bot_polling()
    yield
    await stop_scheduler()


def create_app() -> FastAPI:
    app = FastAPI(
        title="Intelligent TODO Telegram Mini App API",
        version="0.1.0",
        default_response_class=ORJSONResponse,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health", tags=["system"])
    async def health_check() -> dict[str, str]:
        return {"status": "ok", "environment": settings.app_env}

    app.include_router(tasks_router)

    return app


app = create_app()
