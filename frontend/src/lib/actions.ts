// =============================================================================
// Server Actions — CRUD Operations
// =============================================================================
// All mutations go through Server Actions for security:
// 1. Zod validation of all inputs
// 2. XSS sanitization of all string fields
// 3. User ownership verification on every write
// 4. Automatic cache revalidation via revalidatePath
//
// Server Actions have built-in CSRF protection — Next.js validates the
// Origin header on POST requests, preventing cross-site forgery.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { sanitize, sanitizeNullable } from "@/lib/sanitize";
import {
  CreateTaskSchema,
  UpdateTaskSchema,
  TaskIdSchema,
  SubtaskToggleSchema,
  type ActionResult,
  type SerializedTask,
} from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Helper: Serialize a Prisma task to a plain JSON-safe object
// ---------------------------------------------------------------------------

function serializeTask(
  task: Awaited<ReturnType<typeof prisma.task.findFirst>> & {
    subtasks: Array<{
      id: string;
      title: string;
      isCompleted: boolean;
      createdAt: Date;
    }>;
  }
): SerializedTask {
  const total = task!.subtasks.length;
  const completed = task!.subtasks.filter((s) => s.isCompleted).length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    id: task!.id,
    title: task!.title,
    description: task!.description,
    status: task!.status as SerializedTask["status"],
    priority: task!.priority as SerializedTask["priority"],
    dueDate: task!.dueDate?.toISOString() ?? null,
    isRecurring: task!.isRecurring,
    recurrenceInterval: task!.recurrenceInterval,
    progress,
    subtasks: task!.subtasks.map((s) => ({
      id: s.id,
      title: s.title,
      isCompleted: s.isCompleted,
      createdAt: s.createdAt.toISOString(),
    })),
    createdAt: task!.createdAt.toISOString(),
    updatedAt: task!.updatedAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Helper: Ensure user exists in the database (upsert)
// ---------------------------------------------------------------------------

async function ensureUser() {
  const user = await getCurrentUser();
  await prisma.user.upsert({
    where: { id: user.id },
    update: {
      username: user.username,
      firstName: user.firstName,
      languageCode: user.languageCode,
    },
    create: {
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      languageCode: user.languageCode,
    },
  });
  return user;
}

// ---------------------------------------------------------------------------
// GET: Fetch all tasks for the current user
// ---------------------------------------------------------------------------

export async function getTasks(): Promise<SerializedTask[]> {
  const user = await ensureUser();

  const tasks = await prisma.task.findMany({
    where: { userId: user.id },
    include: { subtasks: true },
    orderBy: [
      { status: "asc" },
      { dueDate: { sort: "asc", nulls: "last" } },
      { createdAt: "desc" },
    ],
  });

  return tasks.map(serializeTask);
}

// ---------------------------------------------------------------------------
// CREATE: Add a new task with Zod validation + XSS sanitization
// ---------------------------------------------------------------------------

export async function createTask(
  rawInput: unknown
): Promise<ActionResult<SerializedTask>> {
  try {
    // Step 1: Validate input with Zod
    const parsed = CreateTaskSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input",
      };
    }

    const { title, description, priority, status, dueDate, subtasks } =
      parsed.data;

    // Step 2: Authenticate and ensure user exists
    const user = await ensureUser();

    // Step 3: Sanitize all string inputs to prevent XSS
    const sanitizedTitle = sanitize(title);
    const sanitizedDescription = sanitizeNullable(description);

    // Step 4: Create task with subtasks in a single transaction
    const task = await prisma.task.create({
      data: {
        userId: user.id,
        title: sanitizedTitle,
        description: sanitizedDescription,
        priority,
        status,
        dueDate,
        subtasks: {
          create: subtasks.map((s) => ({
            title: sanitize(s.title),
          })),
        },
      },
      include: { subtasks: true },
    });

    // Step 5: Revalidate the page cache so Server Components re-fetch
    revalidatePath("/");

    return { success: true, data: serializeTask(task) };
  } catch (error) {
    console.error("createTask failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Could not create task",
    };
  }
}

// ---------------------------------------------------------------------------
// UPDATE: Partially update a task (status, title, priority, etc.)
// ---------------------------------------------------------------------------

export async function updateTask(
  taskId: unknown,
  rawInput: unknown
): Promise<ActionResult<SerializedTask>> {
  try {
    // Validate task ID
    const idResult = TaskIdSchema.safeParse(taskId);
    if (!idResult.success) {
      return { success: false, error: "Invalid task ID" };
    }

    // Validate update payload
    const parsed = UpdateTaskSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input",
      };
    }

    const user = await ensureUser();

    // Ownership check: verify the task belongs to the current user
    const existing = await prisma.task.findFirst({
      where: { id: idResult.data, userId: user.id },
    });
    if (!existing) {
      return { success: false, error: "Task not found" };
    }

    // Build update data, sanitizing strings
    const updateData: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) {
      updateData.title = sanitize(parsed.data.title);
    }
    if (parsed.data.description !== undefined) {
      updateData.description = sanitizeNullable(parsed.data.description);
    }
    if (parsed.data.priority !== undefined) {
      updateData.priority = parsed.data.priority;
    }
    if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
    }
    if (parsed.data.dueDate !== undefined) {
      updateData.dueDate = parsed.data.dueDate;
    }

    const task = await prisma.task.update({
      where: { id: idResult.data },
      data: updateData,
      include: { subtasks: true },
    });

    revalidatePath("/");
    return { success: true, data: serializeTask(task) };
  } catch (error) {
    console.error("updateTask failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Could not update task",
    };
  }
}

// ---------------------------------------------------------------------------
// MOVE: Change task status (convenience wrapper around updateTask)
// ---------------------------------------------------------------------------

export async function moveTask(
  taskId: string,
  status: string
): Promise<ActionResult<SerializedTask>> {
  return updateTask(taskId, { status });
}

// ---------------------------------------------------------------------------
// DELETE: Remove a task with ownership verification
// ---------------------------------------------------------------------------

export async function deleteTask(
  taskId: unknown
): Promise<ActionResult> {
  try {
    const idResult = TaskIdSchema.safeParse(taskId);
    if (!idResult.success) {
      return { success: false, error: "Invalid task ID" };
    }

    const user = await ensureUser();

    // Ownership check
    const existing = await prisma.task.findFirst({
      where: { id: idResult.data, userId: user.id },
    });
    if (!existing) {
      return { success: false, error: "Task not found" };
    }

    await prisma.task.delete({ where: { id: idResult.data } });

    revalidatePath("/");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("deleteTask failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Could not delete task",
    };
  }
}

// ---------------------------------------------------------------------------
// TOGGLE SUBTASK: Toggle subtask completion with ownership verification
// ---------------------------------------------------------------------------

export async function toggleSubtask(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const parsed = SubtaskToggleSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input",
      };
    }

    const { taskId, subtaskId, isCompleted } = parsed.data;
    const user = await ensureUser();

    // Verify task ownership
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId: user.id },
    });
    if (!task) {
      return { success: false, error: "Task not found" };
    }

    // Verify subtask belongs to the task
    const subtask = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!subtask) {
      return { success: false, error: "Subtask not found" };
    }

    await prisma.subtask.update({
      where: { id: subtaskId },
      data: { isCompleted },
    });

    revalidatePath("/");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("toggleSubtask failed:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Could not update subtask",
    };
  }
}
