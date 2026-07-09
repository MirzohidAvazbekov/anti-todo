// =============================================================================
// Task Column — Kanban column wrapper
// =============================================================================

import type { LucideIcon } from "lucide-react";

type TaskColumnProps = {
  title: string;
  icon: LucideIcon;
  count: number;
  children: React.ReactNode;
};

export function TaskColumn({ title, icon: Icon, count, children }: TaskColumnProps) {
  return (
    <section className="min-h-56 rounded-2xl border border-white/[0.06] bg-surface p-4 shadow-xl shadow-black/10">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-200">
          <Icon aria-hidden="true" size={17} className="text-primary" />
          <span>{title}</span>
        </div>
        <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-lg bg-background px-2 text-xs font-medium tabular-nums text-muted">
          {count}
        </span>
      </div>
      <div className="mt-4 grid gap-3">{children}</div>
    </section>
  );
}
