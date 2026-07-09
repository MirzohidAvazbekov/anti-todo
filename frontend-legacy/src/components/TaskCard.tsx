import { memo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Circle,
  Trash2,
} from "lucide-react";

import { taskColumns } from "../constants/tasks";
import { impactHaptic, selectionHaptic } from "../lib/telegram";
import type { Task, TaskStatus } from "../store/taskStore";

const priorityStyles = {
  LOW: "bg-emerald-500/12 text-emerald-300",
  MEDIUM: "bg-amber-500/12 text-amber-300",
  HIGH: "bg-red-500/12 text-red-300",
};

function formatDueDate(value: string | null) {
  if (!value) {
    return null;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

type TaskCardProps = {
  task: Task;
  onMove: (status: TaskStatus) => void;
  onDelete: () => void;
  onToggleSubtask: (subtaskId: string, isCompleted: boolean) => void;
};

function TaskCardComponent({
  task,
  onMove,
  onDelete,
  onToggleSubtask,
}: TaskCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const dueDate = formatDueDate(task.due_date);
  const hasSubtasks = task.subtasks.length > 0;

  return (
    <article className="group rounded-lg border border-white/5 bg-tg-bg p-3 shadow-soft transition duration-200 ease-out hover:-translate-y-0.5 hover:border-tg-button/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="break-words text-sm font-semibold leading-5">
            {task.title}
          </h2>
          {task.description ? (
            <p className="mt-1 line-clamp-2 break-words text-sm leading-5 text-tg-hint">
              {task.description}
            </p>
          ) : null}
        </div>
        <button
          aria-label="Delete task"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-tg-hint opacity-70 transition hover:bg-tg-secondary hover:text-red-300 hover:opacity-100"
          onClick={() => {
            impactHaptic("light");
            onDelete();
          }}
          type="button"
        >
          <Trash2 aria-hidden="true" size={16} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`rounded-md px-2 py-1 font-semibold ${priorityStyles[task.priority]}`}
        >
          {task.priority}
        </span>
        {dueDate ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-tg-secondary px-2 py-1 text-tg-hint">
            <CalendarClock aria-hidden="true" size={13} />
            {dueDate}
          </span>
        ) : null}
        {hasSubtasks ? (
          <span className="rounded-md bg-tg-secondary px-2 py-1 text-tg-hint">
            {task.progress}%
          </span>
        ) : null}
      </div>

      {hasSubtasks ? (
        <button
          className="mt-3 flex w-full items-center justify-between rounded-md bg-tg-secondary px-3 py-2 text-left text-sm transition active:scale-[0.99]"
          onClick={() => {
            selectionHaptic();
            setIsExpanded((value) => !value);
          }}
          type="button"
        >
          <span className="text-tg-hint">{task.subtasks.length} subtasks</span>
          <ChevronDown
            aria-hidden="true"
            className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
            size={16}
          />
        </button>
      ) : null}

      <div
        className={`grid transition-all duration-200 ease-out ${
          isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-2 grid gap-2">
            {task.subtasks.map((subtask) => (
              <button
                className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition hover:bg-tg-secondary"
                key={subtask.id}
                onClick={() =>
                  onToggleSubtask(subtask.id, !subtask.is_completed)
                }
                type="button"
              >
                {subtask.is_completed ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="text-tg-button"
                    size={17}
                  />
                ) : (
                  <Circle aria-hidden="true" className="text-tg-hint" size={17} />
                )}
                <span
                  className={
                    subtask.is_completed ? "text-tg-hint line-through" : ""
                  }
                >
                  {subtask.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {taskColumns.map((column) => (
          <button
            className="h-9 rounded-md bg-tg-secondary px-2 text-xs font-semibold text-tg-text transition active:scale-[0.98] disabled:bg-tg-button disabled:text-tg-button-text"
            disabled={task.status === column.status}
            key={column.status}
            onClick={() => onMove(column.status)}
            type="button"
          >
            {column.title}
          </button>
        ))}
      </div>
    </article>
  );
}

export const TaskCard = memo(TaskCardComponent);
