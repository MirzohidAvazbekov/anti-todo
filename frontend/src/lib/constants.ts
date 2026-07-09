// =============================================================================
// Constants
// =============================================================================
// Kanban columns, priorities, and shared UI constants.

import { Columns3, Sparkles, CheckCircle2, type LucideIcon } from "lucide-react";
import type { TaskStatus, TaskPriority } from "@/lib/schemas";

export type KanbanColumn = {
  title: string;
  status: TaskStatus;
  icon: LucideIcon;
};

export const TASK_COLUMNS: KanbanColumn[] = [
  { title: "To Do", status: "TODO", icon: Columns3 },
  { title: "In Progress", status: "IN_PROGRESS", icon: Sparkles },
  { title: "Done", status: "DONE", icon: CheckCircle2 },
] as const;

export const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

export const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "bg-emerald-500/12 text-emerald-400 border-emerald-500/20",
  MEDIUM: "bg-amber-500/12 text-amber-400 border-amber-500/20",
  HIGH: "bg-red-500/12 text-red-400 border-red-500/20",
};
