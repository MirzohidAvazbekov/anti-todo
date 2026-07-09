import html
import logging
from datetime import UTC, datetime

from aiogram import Bot
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Task, TaskStatus

logger = logging.getLogger(__name__)


def reminder_keyboard(task_id: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="✅ Complete", callback_data=f"task:done:{task_id}"),
            ],
            [
                InlineKeyboardButton(text="⏳ Snooze 10m", callback_data=f"task:snooze:10:{task_id}"),
                InlineKeyboardButton(text="⏰ Snooze 1h", callback_data=f"task:snooze:60:{task_id}"),
            ],
        ]
    )


async def dispatch_due_notifications(session: AsyncSession, bot: Bot) -> int:
    """Send notifications for tasks that are due.
    
    Args:
        session: Database session
        bot: Telegram bot instance
        
    Returns:
        Number of notifications sent
    """
    now = datetime.now(UTC)
    result = await session.execute(
        select(Task)
        .where(
            Task.due_date.is_not(None),
            Task.due_date <= now,
            Task.status != TaskStatus.DONE,
            Task.last_notified_at.is_(None),
        )
        .options(selectinload(Task.subtasks))
        .limit(50)
    )
    tasks = list(result.scalars().all())
    sent = 0

    for task in tasks:
        title = html.escape(task.title)
        description = html.escape(task.description or "")
        text = f"<b>⏰ Task reminder</b>\n\n<b>{title}</b>"
        if description:
            text += f"\n{description}"

        try:
            await bot.send_message(
                chat_id=task.user_id,
                text=text,
                parse_mode="HTML",
                reply_markup=reminder_keyboard(str(task.id)),
            )
            task.last_notified_at = now
            sent += 1
        except Exception as exc:
            logger.exception("Failed to send reminder for task id=%s: %s", task.id, exc)

    try:
        if sent:
            await session.commit()
            logger.info("Committed %d task notification updates", sent)
        else:
            await session.rollback()
    except Exception as exc:
        logger.exception("Error during session commit/rollback: %s", exc)
