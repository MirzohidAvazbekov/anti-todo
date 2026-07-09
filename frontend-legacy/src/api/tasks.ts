import { api } from "./axios";
import type { Task, TaskPriority, TaskStatus } from "../store/taskStore";

export type CreateTaskPayload = {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  is_recurring?: boolean;
  recurrence_interval?: string | null;
  subtasks?: Array<{ title: string }>;
};

export type UpdateTaskPayload = Partial<CreateTaskPayload>;

export async function fetchTasks(): Promise<Task[]> {
  const response = await api.get<Task[]>("/api/tasks");
  return response.data;
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const response = await api.post<Task>("/api/tasks", payload);
  return response.data;
}

export async function updateTask(
  taskId: string,
  payload: UpdateTaskPayload,
): Promise<Task> {
  const response = await api.patch<Task>(`/api/tasks/${taskId}`, payload);
  return response.data;
}

export async function deleteTask(taskId: string): Promise<void> {
  await api.delete(`/api/tasks/${taskId}`);
}

export async function updateSubtask(
  taskId: string,
  subtaskId: string,
  payload: { title?: string; is_completed?: boolean },
): Promise<void> {
  await api.patch(`/api/tasks/${taskId}/subtasks/${subtaskId}`, payload);
}
export async function deleteSubtask(
  taskId: string,
  subtaskId: string,
): Promise<void> {
  await api.delete(`/api/tasks/${taskId}/subtasks/${subtaskId}`);
}
