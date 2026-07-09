import { FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { TaskCard } from "./components/TaskCard";
import { TelegramDebugPanel } from "./components/TelegramDebugPanel";
import { ToastViewport } from "./components/ToastViewport";
import { taskColumns } from "./constants/tasks";
import { impactHaptic } from "./lib/telegram";
import { useTelegramTheme } from "./hooks/useTelegramTheme";
import {
  type Task,
  type TaskPriority,
  type TaskStatus,
  useTaskStore,
} from "./store/taskStore";

const priorities: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

export default function App() {
  useTelegramTheme();

  const {
    tasks,
    isLoading,
    isRefreshing,
    error,
    lastSyncedAt,
    loadTasks,
    refreshTasks,
    addTask,
    moveTask,
    toggleSubtask,
    removeTask,
  } = useTaskStore(
    useShallow((state) => ({
      tasks: state.tasks,
      isLoading: state.isLoading,
      isRefreshing: state.isRefreshing,
      error: state.error,
      lastSyncedAt: state.lastSyncedAt,
      loadTasks: state.loadTasks,
      refreshTasks: state.refreshTasks,
      addTask: state.addTask,
      moveTask: state.moveTask,
      toggleSubtask: state.toggleSubtask,
      removeTask: state.removeTask,
    })),
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const groupedTasks = useMemo(() => {
    return taskColumns.reduce<Record<TaskStatus, Task[]>>(
      (acc, column) => {
        acc[column.status] = tasks.filter(
          (task) => task.status === column.status,
        );
        return acc;
      },
      { TODO: [], IN_PROGRESS: [], DONE: [] },
    );
  }, [tasks]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    
    // Validation
    if (!trimmedTitle) {
      setFormError("Task title is required.");
      return;
    }
    
    if (trimmedTitle.length > 255) {
      setFormError("Task title is too long (max 255 characters).");
      return;
    }
    
    if (description.length > 1000) {
      setFormError("Task description is too long (max 1000 characters).");
      return;
    }

    // Validate due date if provided
    if (dueDate) {
      const dueDateTime = new Date(dueDate).getTime();
      const now = Date.now();
      if (dueDateTime < now - 60000) { // Allow 1 minute margin for client clock differences
        setFormError("Due date cannot be in the past.");
        return;
      }
    }

    setIsSaving(true);
    impactHaptic("light");

    try {
      await addTask({
        title: trimmedTitle,
        description: description.trim() || null,
        priority,
        status: "TODO",
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
      });
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setDueDate("");
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not save task.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const syncedLabel = lastSyncedAt
    ? new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastSyncedAt)
    : "never";

  return (
    <main className="min-h-screen bg-tg-bg px-4 py-5 text-tg-text">
      <section className="mx-auto flex max-w-6xl flex-col gap-5">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-tg-hint">
              Telegram Mini App
            </p>
            <h1 className="text-2xl font-semibold tracking-normal">
              Intelligent TODO
            </h1>
          </div>
          <button
            aria-label="Refresh tasks"
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-tg-button text-tg-button-text shadow-soft transition active:scale-95 disabled:opacity-50"
            disabled={isRefreshing}
            onClick={() => {
              impactHaptic("light");
              void refreshTasks();
            }}
            title={isRefreshing ? "Loading..." : "Refresh tasks"}
            type="button"
          >
            {isRefreshing ? (
              <RefreshCw
                aria-hidden="true"
                className="animate-spin"
                size={21}
              />
            ) : (
              <Sparkles aria-hidden="true" size={22} />
            )}
          </button>
        </header>

        <TelegramDebugPanel />

        {error && !isLoading ? (
          <div className="rounded-lg border border-red-400/40 bg-red-500/10 p-4 text-sm">
            <p className="font-semibold text-red-300">
              ⚠️ Failed to load tasks
            </p>
            <p className="mt-1 text-red-300/90">{error}</p>
            <button
              className="mt-3 rounded-md bg-red-500/20 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/30"
              onClick={() => {
                impactHaptic("light");
                void refreshTasks();
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : null}

        <form
          className="grid gap-3 rounded-lg bg-tg-secondary p-4 shadow-soft transition duration-200 lg:grid-cols-[1fr_1fr_auto_auto]"
          onSubmit={handleSubmit}
        >
          <label className="grid gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase text-tg-hint">
                Task
              </span>
              <span className="text-xs text-tg-hint">
                {title.length}/255
              </span>
            </div>
            <input
              className="h-11 rounded-md border border-white/10 bg-tg-bg px-3 text-tg-text outline-none transition focus:border-tg-button disabled:opacity-60"
              onChange={(event) => setTitle(event.target.value.slice(0, 255))}
              placeholder="Write a task"
              value={title}
              disabled={isSaving}
              maxLength={255}
              aria-label="Task title"
              required
            />
          </label>

          <label className="grid gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase text-tg-hint">
                Notes
              </span>
              <span className="text-xs text-tg-hint">
                {description.length}/1000
              </span>
            </div>
            <input
              className="h-11 rounded-md border border-white/10 bg-tg-bg px-3 text-tg-text outline-none transition focus:border-tg-button disabled:opacity-60"
              onChange={(event) => setDescription(event.target.value.slice(0, 1000))}
              placeholder="Optional details"
              value={description}
              disabled={isSaving}
              maxLength={1000}
              aria-label="Task notes"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold uppercase text-tg-hint">
              Priority
            </span>
            <select
              className="h-11 rounded-md border border-white/10 bg-tg-bg px-3 text-tg-text outline-none transition focus:border-tg-button"
              onChange={(event) =>
                setPriority(event.target.value as TaskPriority)
              }
              value={priority}
              disabled={isSaving}
            >
              {priorities.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold uppercase text-tg-hint">
              Reminder
            </span>
            <input
              className="h-11 rounded-md border border-white/10 bg-tg-bg px-3 text-tg-text outline-none transition focus:border-tg-button"
              onChange={(event) => setDueDate(event.target.value)}
              type="datetime-local"
              value={dueDate}
              disabled={isSaving}
            />
          </label>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
            <button
              className="inline-flex h-11 items-center gap-2 rounded-md bg-tg-button px-4 text-sm font-semibold text-tg-button-text transition active:scale-[0.98] disabled:opacity-60"
              disabled={isSaving || isLoading}
              type="submit"
            >
              {isSaving ? (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin"
                  size={18}
                />
              ) : (
                <Plus aria-hidden="true" size={18} />
              )}
              Add task
            </button>
            {formError ? (
              <p className="text-sm font-medium text-red-400">{formError}</p>
            ) : (
              <p className="text-sm text-tg-hint">
                {isRefreshing ? "Syncing..." : `Synced ${syncedLabel}`}
              </p>
            )}
          </div>
        </form>

        <div className="grid gap-3 lg:grid-cols-3">
          {taskColumns.map(({ title: columnTitle, status, icon: Icon }) => (
            <section
              className="min-h-56 rounded-lg border border-white/5 bg-tg-secondary p-4 shadow-soft"
              key={status}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Icon aria-hidden="true" size={18} />
                  <span>{columnTitle}</span>
                </div>
                <span className="rounded-md bg-tg-bg px-2 py-1 text-xs text-tg-hint">
                  {groupedTasks[status].length}
                </span>
              </div>

              <div className="mt-4 grid gap-3">
                {isLoading ? <ColumnSkeleton /> : null}

                {!isLoading && groupedTasks[status].length === 0 ? (
                  <div className="rounded-md border border-dashed border-tg-hint/40 px-3 py-5 text-center text-sm text-tg-hint">
                    No tasks here yet.
                  </div>
                ) : null}

                {groupedTasks[status].map((task) => (
                  <TaskCard
                    key={task.id}
                    onDelete={() => void removeTask(task.id)}
                    onMove={(nextStatus) => void moveTask(task.id, nextStatus)}
                    onToggleSubtask={(subtaskId, isCompleted) =>
                      void toggleSubtask(task.id, subtaskId, isCompleted)
                    }
                    task={task}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>
      <ToastViewport />
    </main>
  );
}

function ColumnSkeleton() {
  return (
    <div className="grid gap-3">
      {[0, 1, 2].map((item) => (
        <div className="rounded-lg bg-tg-bg p-3 shadow-soft" key={item}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="h-4 w-3/4 animate-pulse rounded bg-tg-hint/20" />
              <div className="mt-2 h-3 w-full animate-pulse rounded bg-tg-hint/10" />
              <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-tg-hint/10" />
            </div>
            <div className="h-6 w-12 animate-pulse rounded-full bg-tg-hint/15" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1">
            <div className="h-2 animate-pulse rounded bg-tg-hint/10" />
            <div className="h-2 animate-pulse rounded bg-tg-hint/10" />
            <div className="h-2 animate-pulse rounded bg-tg-hint/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
