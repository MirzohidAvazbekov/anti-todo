import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

import {
  createTask,
  deleteTask,
  fetchTasks,
  type CreateTaskPayload,
  type UpdateTaskPayload,
  updateSubtask,
  updateTask,
} from "../api/tasks";
import { impactHaptic, notificationHaptic } from "../lib/telegram";
import { useToastStore } from "./toastStore";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export type Subtask = {
  id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_recurring: boolean;
  recurrence_interval: string | null;
  progress: number;
  subtasks: Subtask[];
  created_at: string;
  updated_at: string;
};

type TaskCache = {
  tasks: Task[];
  cachedAt: number;
};

type TaskState = {
  tasks: Task[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  lastSyncedAt: number | null;
  setTasks: (tasks: Task[]) => void;
  hydrateFromCache: () => void;
  loadTasks: () => Promise<void>;
  refreshTasks: () => Promise<void>;
  addTask: (payload: CreateTaskPayload) => Promise<Task>;
  patchTask: (taskId: string, payload: UpdateTaskPayload) => Promise<Task>;
  moveTask: (taskId: string, status: TaskStatus) => Promise<void>;
  toggleSubtask: (
    taskId: string,
    subtaskId: string,
    isCompleted: boolean,
  ) => Promise<void>;
  removeTask: (taskId: string) => Promise<void>;
};

const cacheKey = "intelligent-todo-tasks-v1";

function readCache(): TaskCache | null {
  try {
    const raw = localStorage.getItem(cacheKey);
    return raw ? (JSON.parse(raw) as TaskCache) : null;
  } catch {
    return null;
  }
}

function writeCache(tasks: Task[]) {
  localStorage.setItem(
    cacheKey,
    JSON.stringify({
      tasks,
      cachedAt: Date.now(),
    } satisfies TaskCache),
  );
}

function calculateProgress(subtasks: Subtask[]) {
  if (!subtasks.length) {
    return 0;
  }

  const completed = subtasks.filter((subtask) => subtask.is_completed).length;
  return Math.round((completed / subtasks.length) * 100);
}

function rollback(previousTasks: Task[], message: string) {
  notificationHaptic("error");
  useToastStore.getState().pushToast(message, "error");
  writeCache(previousTasks);
  return { tasks: previousTasks, error: message };
}

export const useTaskStore = create<TaskState>()(
  subscribeWithSelector((set, get) => ({
    tasks: [],
    isLoading: false,
    isRefreshing: false,
    error: null,
    lastSyncedAt: null,
    setTasks: (tasks) => {
      writeCache(tasks);
      set({ tasks, lastSyncedAt: Date.now() });
    },
    hydrateFromCache: () => {
      const cache = readCache();
      if (cache?.tasks.length) {
        set({
          tasks: cache.tasks,
          lastSyncedAt: cache.cachedAt,
          isLoading: false,
        });
      }
    },
    loadTasks: async () => {
      const cache = readCache();
      if (cache?.tasks.length) {
        set({
          tasks: cache.tasks,
          lastSyncedAt: cache.cachedAt,
          isLoading: false,
          isRefreshing: true,
          error: null,
        });
      } else {
        set({ isLoading: true, error: null });
      }

      try {
        const tasks = await fetchTasks();
        writeCache(tasks);
        set({
          tasks,
          isLoading: false,
          isRefreshing: false,
          error: null,
          lastSyncedAt: Date.now(),
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not load tasks";
        notificationHaptic("error");
        useToastStore.getState().pushToast(message, "error");
        set({ error: message, isLoading: false, isRefreshing: false });
      }
    },
    refreshTasks: async () => {
      set({ isRefreshing: true, error: null });
      try {
        const tasks = await fetchTasks();
        writeCache(tasks);
        set({
          tasks,
          isRefreshing: false,
          error: null,
          lastSyncedAt: Date.now(),
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not refresh tasks";
        notificationHaptic("error");
        useToastStore.getState().pushToast(message, "error");
        set({ error: message, isRefreshing: false });
      }
    },
    addTask: async (payload) => {
      const previousTasks = get().tasks;
      const optimisticTask: Task = {
        id: `optimistic-${crypto.randomUUID()}`,
        title: payload.title,
        description: payload.description ?? null,
        status: payload.status ?? "TODO",
        priority: payload.priority ?? "MEDIUM",
        due_date: payload.due_date ?? null,
        is_recurring: payload.is_recurring ?? false,
        recurrence_interval: payload.recurrence_interval ?? null,
        progress: 0,
        subtasks: (payload.subtasks ?? []).map((subtask) => ({
          id: `optimistic-${crypto.randomUUID()}`,
          title: subtask.title,
          is_completed: false,
          created_at: new Date().toISOString(),
        })),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      optimisticTask.progress = calculateProgress(optimisticTask.subtasks);

      const optimisticTasks = [optimisticTask, ...previousTasks];
      writeCache(optimisticTasks);
      set({ tasks: optimisticTasks, error: null });
      impactHaptic("light");

      try {
        const task = await createTask(payload);
        const tasks = get().tasks.map((existing) =>
          existing.id === optimisticTask.id ? task : existing,
        );
        writeCache(tasks);
        set({ tasks, lastSyncedAt: Date.now() });
        return task;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not save task";
        set(rollback(previousTasks, message));
        throw error;
      }
    },
    patchTask: async (taskId, payload) => {
      const previousTasks = get().tasks;
      const optimisticTasks = previousTasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              title: payload.title ?? task.title,
              description:
                "description" in payload ? payload.description ?? null : task.description,
              status: payload.status ?? task.status,
              priority: payload.priority ?? task.priority,
              due_date: "due_date" in payload ? payload.due_date ?? null : task.due_date,
              is_recurring: payload.is_recurring ?? task.is_recurring,
              recurrence_interval:
                "recurrence_interval" in payload
                  ? payload.recurrence_interval ?? null
                  : task.recurrence_interval,
            }
          : task,
      );
      writeCache(optimisticTasks);
      set({ tasks: optimisticTasks, error: null });

      try {
        const task = await updateTask(taskId, payload);
        const tasks = get().tasks.map((existing) =>
          existing.id === taskId ? task : existing,
        );
        writeCache(tasks);
        set({ tasks, lastSyncedAt: Date.now() });
        return task;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not update task";
        set(rollback(previousTasks, message));
        throw error;
      }
    },
    moveTask: async (taskId, status) => {
      const previousTasks = get().tasks;
      const task = previousTasks.find((item) => item.id === taskId);
      if (!task || task.status === status) {
        return;
      }

      const optimisticTasks = previousTasks.map((item) =>
        item.id === taskId ? { ...item, status } : item,
      );
      writeCache(optimisticTasks);
      set({ tasks: optimisticTasks, error: null });
      impactHaptic(status === "DONE" ? "medium" : "light");

      try {
        const updatedTask = await updateTask(taskId, { status });
        const tasks = get().tasks.map((item) =>
          item.id === taskId ? updatedTask : item,
        );
        writeCache(tasks);
        set({ tasks, lastSyncedAt: Date.now() });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Move failed. Rolled back.";
        set(rollback(previousTasks, message));
      }
    },
    toggleSubtask: async (taskId, subtaskId, isCompleted) => {
      const previousTasks = get().tasks;
      const optimisticTasks = previousTasks.map((task) => {
        if (task.id !== taskId) {
          return task;
        }

        const subtasks = task.subtasks.map((subtask) =>
          subtask.id === subtaskId
            ? { ...subtask, is_completed: isCompleted }
            : subtask,
        );

        return {
          ...task,
          subtasks,
          progress: calculateProgress(subtasks),
        };
      });

      writeCache(optimisticTasks);
      set({ tasks: optimisticTasks, error: null });
      impactHaptic("light");

      try {
        await updateSubtask(taskId, subtaskId, { is_completed: isCompleted });
        set({ lastSyncedAt: Date.now() });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Subtask update failed. Rolled back.";
        set(rollback(previousTasks, message));
      }
    },
    removeTask: async (taskId) => {
      const previousTasks = get().tasks;
      const optimisticTasks = previousTasks.filter((task) => task.id !== taskId);
      writeCache(optimisticTasks);
      set({ tasks: optimisticTasks, error: null });
      impactHaptic("light");

      try {
        await deleteTask(taskId);
        set({ lastSyncedAt: Date.now() });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Delete failed. Rolled back.";
        set(rollback(previousTasks, message));
      }
    },
  })),
);
