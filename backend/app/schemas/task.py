import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.task import TaskPriority, TaskStatus


class SubtaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class SubtaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    is_completed: bool | None = None


class SubtaskRead(BaseModel):
    id: uuid.UUID
    title: str
    is_completed: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    status: TaskStatus = TaskStatus.TODO
    priority: TaskPriority = TaskPriority.MEDIUM
    due_date: datetime | None = None
    is_recurring: bool = False
    recurrence_interval: str | None = Field(default=None, max_length=255)
    subtasks: list[SubtaskCreate] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: datetime | None = None
    is_recurring: bool | None = None
    recurrence_interval: str | None = Field(default=None, max_length=255)


class TaskRead(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    due_date: datetime | None
    is_recurring: bool
    recurrence_interval: str | None
    progress: int
    subtasks: list[SubtaskRead]
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
