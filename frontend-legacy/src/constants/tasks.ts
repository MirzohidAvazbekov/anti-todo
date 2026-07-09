import { CheckCircle2, Columns3, Sparkles } from "lucide-react";

import type { TaskStatus } from "../store/taskStore";

export type KanbanColumn = {
  title: string;
  status: TaskStatus;
  icon: typeof Columns3;
};

export const taskColumns: KanbanColumn[] = [
  { title: "To Do", status: "TODO", icon: Columns3 },
  { title: "In Progress", status: "IN_PROGRESS", icon: Sparkles },
  { title: "Done", status: "DONE", icon: CheckCircle2 },
];
