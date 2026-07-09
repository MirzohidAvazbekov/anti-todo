import logging
import uuid
from datetime import UTC, datetime, timedelta

from aiogram import Router
from aiogram.types import CallbackQuery
from sqlalchemy import select

from app.db.database import async_session_maker
from app.models import Task, TaskStatus

logger = logging.getLogger(__name__)
router = Router(name="task_callbacks")


@router.callback_query()
async def handle_task_callback(callback: CallbackQuery) -> None:
    data = callback.data or ""
    parts = data.split(":")
    if len(parts) < 3 or parts[0] != "task":
        return

    action = parts[1]

    try:
        if action == "done" and len(parts) == 3:
            task_id = uuid.UUID(parts[2])
            await complete_task(task_id)
            await callback.answer("Task completed")
            if callback.message:
                await callback.message.edit_reply_markup(reply_markup=None)
            return

        if action == "snooze" and len(parts) == 4:
            minutes = int(parts[2])
            task_id = uuid.UUID(parts[3])
            await snooze_task(task_id, minutes)
            await callback.answer(f"Snoozed for {minutes} minutes")
            if callback.message:
                await callback.message.edit_reply_markup(reply_markup=None)
            return

        await callback.answer("Unknown action", show_alert=True)
    except Exception:
        logger.exception("Failed to handle callback data=%s", data)
        await callback.answer("Could not update task", show_alert=True)


async def complete_task(task_id: uuid.UUID) -> None:
    async with async_session_maker() as session:
        result = await session.execute(select(Task).where(Task.id == task_id))
        task = result.scalar_one_or_none()
        if task is None:
            raise ValueError("task not found")
        task.status = TaskStatus.DONE
        task.last_notified_at = datetime.now(UTC)
        await session.commit()


async def snooze_task(task_id: uuid.UUID, minutes: int) -> None:
    async with async_session_maker() as session:
        result = await session.execute(select(Task).where(Task.id == task_id))
        task = result.scalar_one_or_none()
        if task is None:
            raise ValueError("task not found")
        task.due_date = datetime.now(UTC) + timedelta(minutes=minutes)
        task.last_notified_at = None
        await session.commit()
