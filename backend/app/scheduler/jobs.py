import logging

from aiogram import Bot

from app.db.database import async_session_maker
from app.services.notifications import dispatch_due_notifications

logger = logging.getLogger(__name__)


async def notification_tick(bot: Bot) -> None:
    async with async_session_maker() as session:
        try:
            sent = await dispatch_due_notifications(session, bot)
            logger.info("Scheduler notification tick complete; sent=%s", sent)
        except Exception:
            logger.exception("Scheduler notification tick failed")
