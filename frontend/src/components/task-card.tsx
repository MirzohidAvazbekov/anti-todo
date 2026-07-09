// =============================================================================
// Task Card — Individual task with animations and micro-interactions
// =============================================================================
// Memoized for performance. Renders priority badges, due dates, subtask
// accordion, and status move buttons with smooth transitions.

"use client";

import { memo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Circle,
  Trash2,
} from "lucide-react";
import { TASK_COLUMNS, PRIORITY_STYLES } from "@/lib/constants";
import type { SerializedTask, TaskStatus } from "@/lib/schemas";

function formatDueDate(value: string | null): string | null {
  if (!value) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

type TaskCardProps = {
  task: SerializedTask;
  onMove: (status: TaskStatus) => void;
  onDelete: () => void;
  onToggleSubtask: (subtaskId: string, isCompleted: boolean) => void;
  isOptimistic?: boolean;
};

function TaskCardComponent({
  task,
  onMove,
  onDelete,
  onToggleSubtask,
  isOptimistic,
}: TaskCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const dueDate = formatDueDate(task.dueDate);
  const hasSubtasks = task.subtasks.length > 0;

  return (
    <article
      className={`
        group rounded-xl border border-white/[0.06] bg-surface p-4
        shadow-lg shadow-black/10 transition-all duration-300 ease-out
        hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5
        animate-task-in
        ${isOptimistic ? "opacity-70" : ""}
      `}
    >
      {/* Header: title + delete */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-semibold leading-6 text-slate-100">
            {task.title}
          </h2>
          {task.description && (
            <p className="mt-1 line-clamp-2 break-words text-sm leading-5 text-muted">
              {task.description}
            </p>
          )}
        </div>
        <button
          aria-label="Delete task"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                     text-muted opacity-0 transition-all duration-200
                     group-hover:opacity-70 hover:!opacity-100 hover:bg-red-500/10 hover:text-red-400"
          onClick={onDelete}
          type="button"
        >
          <Trash2 aria-hidden="true" size={15} />
        </button>
      </div>

      {/* Badges: priority, due date, progress */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${PRIORITY_STYLES[task.priority]}`}
        >
          {task.priority}
        </span>
        {dueDate && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-background px-2.5 py-1 text-xs text-muted">
            <CalendarClock aria-hidden="true" size={12} />
            {dueDate}
          </span>
        )}
        {hasSubtasks && (
          <span className="rounded-lg border border-white/[0.06] bg-background px-2.5 py-1 text-xs tabular-nums text-muted">
            {task.progress}%
          </span>
        )}
      </div>

      {/* Subtask accordion */}
      {hasSubtasks && (
        <button
          className="mt-3 flex w-full items-center justify-between rounded-xl
                     border border-white/[0.06] bg-background px-3 py-2.5
                     text-left text-sm transition-all duration-200
                     hover:border-white/[0.1] active:scale-[0.99]"
          onClick={() => setIsExpanded((v) => !v)}
          type="button"
        >
          <span className="text-muted">{task.subtasks.length} subtasks</span>
          <ChevronDown
            aria-hidden="true"
            className={`text-muted transition-transform duration-300 ${
              isExpanded ? "rotate-180" : ""
            }`}
            size={15}
          />
        </button>
      )}

      <div
        className={`grid transition-all duration-300 ease-out ${
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-2 grid gap-1">
            {task.subtasks.map((subtask) => (
              <button
                key={subtask.id}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-left text-sm transition-all duration-200
                           hover:bg-white/[0.04]"
                onClick={() =>
                  onToggleSubtask(subtask.id, !subtask.isCompleted)
                }
                type="button"
              >
                {subtask.isCompleted ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="text-primary shrink-0"
                    size={16}
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="text-muted shrink-0"
                    size={16}
                  />
                )}
                <span
                  className={
                    subtask.isCompleted
                      ? "text-muted line-through"
                      : "text-slate-300"
                  }
                >
                  {subtask.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Status move buttons */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {TASK_COLUMNS.map((column) => (
          <button
            key={column.status}
            className={`h-9 rounded-xl text-xs font-semibold transition-all duration-200
                        active:scale-[0.97]
                        ${
                          task.status === column.status
                            ? "bg-primary text-white shadow-md shadow-primary/25"
                            : "border border-white/[0.06] bg-background text-muted hover:border-white/[0.12] hover:text-slate-300"
                        }`}
            disabled={task.status === column.status}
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
