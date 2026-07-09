import logging
import asyncio

from aiogram import Bot
from aiogram import Dispatcher
from aiogram.exceptions import TelegramConflictError
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.bot.handlers import router as callback_router
from app.core.config import settings
from app.scheduler.jobs import notification_tick

logger = logging.getLogger(__name__)

bot = Bot(token=settings.bot_token)
dispatcher = Dispatcher()
dispatcher.include_router(callback_router)
scheduler = AsyncIOScheduler(timezone="UTC")
polling_task: asyncio.Task[None] | None = None


async def _polling_with_error_handling() -> None:
    """Start polling with graceful error handling for conflicts."""
    max_retries = 10
    retries = 0
    
    while retries < max_retries:
        try:
            await dispatcher.start_polling(
                bot,
                allowed_updates=dispatcher.resolve_used_update_types(),
            )
            break  # If successful, break the loop
        except TelegramConflictError as exc:
            retries += 1
            logger.warning(
                "Telegram conflict (attempt %d/%d): bot is already polling elsewhere. "
                "This is normal if multiple instances are running. Error: %s",
                retries,
                max_retries,
                exc,
            )
            if retries >= max_retries:
                logger.error(
                    "Failed to start bot polling after %d attempts due to conflict. "
                    "This usually means another bot instance is running with the same token.",
                    max_retries,
                )
                break
        except asyncio.CancelledError:
            logger.info("Bot polling cancelled")
            break
        except Exception as exc:
            logger.error("Unexpected error in bot polling: %s", exc, exc_info=True)
            break


async def start_bot_polling() -> None:
    """Start bot polling if enabled in configuration."""
    global polling_task
    
    if not settings.enable_bot_polling:
        logger.info("Bot polling is disabled in configuration")
        return
    
    if polling_task and not polling_task.done():
        logger.info("Bot polling task already running")
        return

    try:
        polling_task = asyncio.create_task(_polling_with_error_handling())
        logger.info("Aiogram polling started for callback query handling")
    except Exception as exc:
        logger.error("Failed to start bot polling: %s", exc, exc_info=True)


def start_scheduler() -> None:
    if scheduler.running:
        return

    scheduler.add_job(
        notification_tick,
        "interval",
        seconds=settings.scheduler_interval_seconds,
        args=[bot],
        id="notification_tick",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    scheduler.start()
    logger.info(
        "APScheduler started; interval=%ss",
        settings.scheduler_interval_seconds,
    )


async def stop_scheduler() -> None:
    global polling_task
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped")
    if polling_task and not polling_task.done():
        polling_task.cancel()
        try:
            await polling_task
        except asyncio.CancelledError:
            pass
    await bot.session.close()
