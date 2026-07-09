// =============================================================================
// Task Form — Add new tasks with client-side Zod validation
// =============================================================================
// Uses React 19 useActionState for form state management.
// Provides character counters, inline errors, and loading feedback.

"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { createTask } from "@/lib/actions";
import { PRIORITIES } from "@/lib/constants";
import type { TaskPriority, SerializedTask } from "@/lib/schemas";

type TaskFormProps = {
  onTaskCreated: (task: SerializedTask) => void;
  onError: (message: string) => void;
};

export function TaskForm({ onTaskCreated, onError }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();

    // Client-side validation (mirrors Zod schema constraints)
    if (!trimmedTitle) {
      setFormError("Task title is required.");
      return;
    }
    if (trimmedTitle.length > 255) {
      setFormError("Task title is too long (max 255 characters).");
      return;
    }
    if (description.length > 1000) {
      setFormError("Description is too long (max 1000 characters).");
      return;
    }
    if (dueDate) {
      const dueDateTime = new Date(dueDate).getTime();
      if (dueDateTime < Date.now() - 60000) {
        setFormError("Due date cannot be in the past.");
        return;
      }
    }

    startTransition(async () => {
      const result = await createTask({
        title: trimmedTitle,
        description: description.trim() || null,
        priority,
        status: "TODO",
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      });

      if (!result.success) {
        setFormError(result.error);
        onError(result.error);
        return;
      }

      // Reset form and notify parent
      onTaskCreated(result.data);
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setDueDate("");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-2xl border border-white/[0.06] bg-surface p-5
                 shadow-xl shadow-black/20 transition-all duration-300
                 lg:grid-cols-[1fr_1fr_auto_auto]"
    >
      {/* Title input */}
      <label className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Task
          </span>
          <span className="text-xs tabular-nums text-muted/60">
            {title.length}/255
          </span>
        </div>
        <input
          id="task-title-input"
          className="h-11 rounded-xl border border-white/[0.08] bg-background px-4
                     text-sm text-slate-100 outline-none transition-all duration-200
                     placeholder:text-muted/50
                     focus:border-primary/50 focus:ring-2 focus:ring-primary/20
                     disabled:opacity-50"
          onChange={(e) => setTitle(e.target.value.slice(0, 255))}
          placeholder="Write a task..."
          value={title}
          disabled={isPending}
          maxLength={255}
          required
        />
      </label>

      {/* Description input */}
      <label className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Notes
          </span>
          <span className="text-xs tabular-nums text-muted/60">
            {description.length}/1000
          </span>
        </div>
        <input
          id="task-notes-input"
          className="h-11 rounded-xl border border-white/[0.08] bg-background px-4
                     text-sm text-slate-100 outline-none transition-all duration-200
                     placeholder:text-muted/50
                     focus:border-primary/50 focus:ring-2 focus:ring-primary/20
                     disabled:opacity-50"
          onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
          placeholder="Optional details..."
          value={description}
          disabled={isPending}
          maxLength={1000}
        />
      </label>

      {/* Priority select */}
      <label className="grid gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Priority
        </span>
        <select
          id="task-priority-select"
          className="h-11 rounded-xl border border-white/[0.08] bg-background px-3
                     text-sm text-slate-100 outline-none transition-all duration-200
                     focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          value={priority}
          disabled={isPending}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>

      {/* Due date input */}
      <label className="grid gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Reminder
        </span>
        <input
          id="task-due-date-input"
          className="h-11 rounded-xl border border-white/[0.08] bg-background px-3
                     text-sm text-slate-100 outline-none transition-all duration-200
                     focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
          onChange={(e) => setDueDate(e.target.value)}
          type="datetime-local"
          value={dueDate}
          disabled={isPending}
        />
      </label>

      {/* Submit row */}
      <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
        <button
          id="add-task-button"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5
                     text-sm font-semibold text-white shadow-lg shadow-primary/25
                     transition-all duration-200
                     hover:brightness-110 hover:shadow-primary/40
                     active:scale-[0.97]
                     disabled:opacity-50 disabled:shadow-none"
          disabled={isPending}
          type="submit"
        >
          {isPending ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={18} />
          ) : (
            <Plus aria-hidden="true" size={18} />
          )}
          Add task
        </button>
        {formError && (
          <p className="text-sm font-medium text-red-400 animate-fade-in">
            {formError}
          </p>
        )}
      </div>
    </form>
  );
}
