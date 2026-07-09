import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import CurrentTelegramUser
from app.db.database import get_session
from app.models import Subtask, Task
from app.schemas.task import (
    SubtaskCreate,
    SubtaskRead,
    SubtaskUpdate,
    TaskCreate,
    TaskRead,
    TaskUpdate,
)
from app.services.users import upsert_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def serialize_task(task: Task) -> TaskRead:
    total = len(task.subtasks)
    completed = sum(1 for subtask in task.subtasks if subtask.is_completed)
    progress = round((completed / total) * 100) if total else 0
    return TaskRead.model_validate(
        {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "status": task.status,
            "priority": task.priority,
            "due_date": task.due_date,
            "is_recurring": task.is_recurring,
            "recurrence_interval": task.recurrence_interval,
            "progress": progress,
            "subtasks": task.subtasks,
            "created_at": task.created_at,
            "updated_at": task.updated_at,
        }
    )


async def get_user_task(
    session: AsyncSession,
    task_id: uuid.UUID,
    user_id: int,
) -> Task:
    result = await session.execute(
        select(Task)
        .where(Task.id == task_id, Task.user_id == user_id)
        .options(selectinload(Task.subtasks))
    )
    task = result.scalar_one_or_none()
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.get("", response_model=list[TaskRead])
async def list_tasks(
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> list[TaskRead]:
    await upsert_user(session, telegram_user)
    result = await session.execute(
        select(Task)
        .where(Task.user_id == telegram_user.id)
        .options(selectinload(Task.subtasks))
        .order_by(Task.status.asc(), Task.due_date.asc().nulls_last(), Task.created_at.desc())
    )
    return [serialize_task(task) for task in result.scalars().all()]


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> TaskRead:
    try:
        await upsert_user(session, telegram_user)
        task = Task(
            user_id=telegram_user.id,
            title=payload.title,
            description=payload.description,
            status=payload.status,
            priority=payload.priority,
            due_date=payload.due_date,
            is_recurring=payload.is_recurring,
            recurrence_interval=payload.recurrence_interval,
        )
        task.subtasks = [Subtask(title=subtask.title) for subtask in payload.subtasks]
        session.add(task)
        await session.commit()
        await session.refresh(task, attribute_names=["subtasks"])
        return serialize_task(task)
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while creating task")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create task",
        ) from exc


@router.patch("/{task_id}", response_model=TaskRead)
async def update_task(
    task_id: uuid.UUID,
    payload: TaskUpdate,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> TaskRead:
    try:
        task = await get_user_task(session, task_id, telegram_user.id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(task, field, value)
        await session.commit()
        await session.refresh(task, attribute_names=["subtasks"])
        return serialize_task(task)
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while updating task id=%s", task_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update task",
        ) from exc


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: uuid.UUID,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> None:
    try:
        task = await get_user_task(session, task_id, telegram_user.id)
        await session.delete(task)
        await session.commit()
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while deleting task id=%s", task_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not delete task",
        ) from exc


@router.post(
    "/{task_id}/subtasks",
    response_model=SubtaskRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_subtask(
    task_id: uuid.UUID,
    payload: SubtaskCreate,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> SubtaskRead:
    try:
        await get_user_task(session, task_id, telegram_user.id)
        subtask = Subtask(task_id=task_id, title=payload.title)
        session.add(subtask)
        await session.commit()
        await session.refresh(subtask)
        return SubtaskRead.model_validate(subtask)
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while creating subtask")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create subtask",
        ) from exc


@router.patch("/{task_id}/subtasks/{subtask_id}", response_model=SubtaskRead)
async def update_subtask(
    task_id: uuid.UUID,
    subtask_id: uuid.UUID,
    payload: SubtaskUpdate,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> SubtaskRead:
    try:
        await get_user_task(session, task_id, telegram_user.id)
        subtask = await session.get(Subtask, subtask_id)
        if subtask is None or subtask.task_id != task_id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subtask not found")
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(subtask, field, value)
        await session.commit()
        await session.refresh(subtask)
        return SubtaskRead.model_validate(subtask)
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while updating subtask")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update subtask",
        ) from exc

@router.delete("/{task_id}/subtasks/{subtask_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subtask(
    task_id: uuid.UUID,
    subtask_id: uuid.UUID,
    telegram_user: CurrentTelegramUser,
    session: AsyncSession = Depends(get_session),
) -> None:
    try:
        await get_user_task(session, task_id, telegram_user.id)
        subtask = await session.get(Subtask, subtask_id)
        if subtask is None or subtask.task_id != task_id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subtask not found")
        await session.delete(subtask)
        await session.commit()
    except SQLAlchemyError as exc:
        await session.rollback()
        logger.exception("Database error while deleting subtask")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not delete subtask",
        ) from exc