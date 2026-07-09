// =============================================================================
// Zod Validation Schemas
// =============================================================================
// Rigorous runtime validation for all inputs. Used in both Server Actions
// and client-side form validation to guarantee type-safety across boundaries.

import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum Schemas — Single source of truth for status & priority values
// ---------------------------------------------------------------------------

export const TaskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE"]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH"]);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

// ---------------------------------------------------------------------------
// Subtask Schemas
// ---------------------------------------------------------------------------

export const SubtaskCreateSchema = z.object({
  title: z
    .string()
    .min(1, "Subtask title is required")
    .max(255, "Subtask title is too long (max 255 characters)"),
});

export const SubtaskToggleSchema = z.object({
  taskId: z.string().uuid("Invalid task ID"),
  subtaskId: z.string().uuid("Invalid subtask ID"),
  isCompleted: z.boolean(),
});

// ---------------------------------------------------------------------------
// Task Creation Schema — validates all fields with strict constraints
// ---------------------------------------------------------------------------

export const CreateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Task title is required")
    .max(255, "Task title is too long (max 255 characters)"),
  description: z
    .string()
    .max(1000, "Description is too long (max 1000 characters)")
    .nullable()
    .optional()
    .transform((v) => v || null),
  priority: TaskPrioritySchema.default("MEDIUM"),
  status: TaskStatusSchema.default("TODO"),
  dueDate: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
  subtasks: z.array(SubtaskCreateSchema).default([]),
});

export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

// ---------------------------------------------------------------------------
// Task Update Schema — partial, only supplied fields are applied
// ---------------------------------------------------------------------------

export const UpdateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Task title is required")
    .max(255, "Task title is too long")
    .optional(),
  description: z
    .string()
    .max(1000, "Description is too long")
    .nullable()
    .optional(),
  priority: TaskPrioritySchema.optional(),
  status: TaskStatusSchema.optional(),
  dueDate: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional()
    .transform((v) => (v ? new Date(v) : v === null ? null : undefined)),
});

export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;

// ---------------------------------------------------------------------------
// ID validation
// ---------------------------------------------------------------------------

export const TaskIdSchema = z.string().uuid("Invalid task ID");

// ---------------------------------------------------------------------------
// Action Result — typed wrapper for Server Action responses
// ---------------------------------------------------------------------------

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

// ---------------------------------------------------------------------------
// Serialized types for client components
// ---------------------------------------------------------------------------

export type SerializedSubtask = {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: string;
};

export type SerializedTask = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  isRecurring: boolean;
  recurrenceInterval: string | null;
  progress: number;
  subtasks: SerializedSubtask[];
  createdAt: string;
  updatedAt: string;
};
