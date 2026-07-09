// =============================================================================
// Task Board — Main client component with Optimistic UI
// =============================================================================
// Uses React 19's useOptimistic for zero-latency perception:
// - Adding a task → instantly appears in "To Do" column
// - Moving a task → instantly moves to the target column
// - Deleting a task → instantly removed from the board
// - Toggling subtask → instantly updates completion state
//
// All operations are rolled back on server error with toast notification.

"use client";

import { useOptimistic, useCallback } from "react";
import { TaskForm } from "@/components/task-form";
import { TaskCard } from "@/components/task-card";
import { TaskColumn } from "@/components/task-column";
import { ToastViewport } from "@/components/toast-viewport";
import { useToast } from "@/hooks/use-toast";
import { TASK_COLUMNS } from "@/lib/constants";
import {
  moveTask as moveTaskAction,
  deleteTask as deleteTaskAction,
  toggleSubtask as toggleSubtaskAction,
} from "@/lib/actions";
import type { SerializedTask, TaskStatus } from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Optimistic action types
// ---------------------------------------------------------------------------

type OptimisticAction =
  | { type: "add"; task: SerializedTask }
  | { type: "move"; taskId: string; status: TaskStatus }
  | { type: "delete"; taskId: string }
  | {
      type: "toggle-subtask";
      taskId: string;
      subtaskId: string;
      isCompleted: boolean;
    };

// ---------------------------------------------------------------------------
// Optimistic reducer — applies instant UI mutations
// ---------------------------------------------------------------------------

function optimisticReducer(
  tasks: SerializedTask[],
  action: OptimisticAction
): SerializedTask[] {
  switch (action.type) {
    case "add":
      return [action.task, ...tasks];

    case "move":
      return tasks.map((t) =>
        t.id === action.taskId ? { ...t, status: action.status } : t
      );

    case "delete":
      return tasks.filter((t) => t.id !== action.taskId);

    case "toggle-subtask":
      return tasks.map((t) => {
        if (t.id !== action.taskId) return t;
        const subtasks = t.subtasks.map((s) =>
          s.id === action.subtaskId
            ? { ...s, isCompleted: action.isCompleted }
            : s
        );
        const total = subtasks.length;
        const completed = subtasks.filter((s) => s.isCompleted).length;
        return {
          ...t,
          subtasks,
          progress: total > 0 ? Math.round((completed / total) * 100) : 0,
        };
      });

    default:
      return tasks;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type TaskBoardProps = {
  initialTasks: SerializedTask[];
};

export function TaskBoard({ initialTasks }: TaskBoardProps) {
  const [optimisticTasks, addOptimistic] = useOptimistic(
    initialTasks,
    optimisticReducer
  );
  const { toasts, pushToast, dismissToast } = useToast();

  // Group tasks by status for Kanban columns
  const groupedTasks = TASK_COLUMNS.reduce<Record<TaskStatus, SerializedTask[]>>(
    (acc, column) => {
      acc[column.status] = optimisticTasks.filter(
        (t) => t.status === column.status
      );
      return acc;
    },
    { TODO: [], IN_PROGRESS: [], DONE: [] }
  );

  // Handlers — each applies an optimistic update before calling the server
  const handleTaskCreated = useCallback(
    (task: SerializedTask) => {
      addOptimistic({ type: "add", task });
      pushToast("Task created", "success");
    },
    [addOptimistic, pushToast]
  );

  const handleMove = useCallback(
    async (taskId: string, status: TaskStatus) => {
      addOptimistic({ type: "move", taskId, status });
      const result = await moveTaskAction(taskId, status);
      if (!result.success) {
        pushToast(result.error, "error");
      }
    },
    [addOptimistic, pushToast]
  );

  const handleDelete = useCallback(
    async (taskId: string) => {
      addOptimistic({ type: "delete", taskId });
      const result = await deleteTaskAction(taskId);
      if (!result.success) {
        pushToast(result.error, "error");
      } else {
        pushToast("Task deleted", "info");
      }
    },
    [addOptimistic, pushToast]
  );

  const handleToggleSubtask = useCallback(
    async (taskId: string, subtaskId: string, isCompleted: boolean) => {
      addOptimistic({ type: "toggle-subtask", taskId, subtaskId, isCompleted });
      const result = await toggleSubtaskAction({ taskId, subtaskId, isCompleted });
      if (!result.success) {
        pushToast(result.error, "error");
      }
    },
    [addOptimistic, pushToast]
  );

  const handleError = useCallback(
    (message: string) => {
      pushToast(message, "error");
    },
    [pushToast]
  );

  return (
    <>
      <TaskForm onTaskCreated={handleTaskCreated} onError={handleError} />

      <div className="grid gap-4 lg:grid-cols-3">
        {TASK_COLUMNS.map(({ title, status, icon }) => (
          <TaskColumn
            key={status}
            title={title}
            icon={icon}
            count={groupedTasks[status].length}
          >
            {groupedTasks[status].length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-6 text-center text-sm text-muted">
                No tasks here yet.
              </div>
            ) : null}

            {groupedTasks[status].map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                isOptimistic={task.id.startsWith("optimistic-")}
                onDelete={() => handleDelete(task.id)}
                onMove={(nextStatus) => handleMove(task.id, nextStatus)}
                onToggleSubtask={(subtaskId, completed) =>
                  handleToggleSubtask(task.id, subtaskId, completed)
                }
              />
            ))}
          </TaskColumn>
        ))}
      </div>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
