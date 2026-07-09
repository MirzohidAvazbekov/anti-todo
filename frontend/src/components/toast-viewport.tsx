// =============================================================================
// Toast Viewport — Renders toast notifications with slide-up animation
// =============================================================================

"use client";

import { X } from "lucide-react";
import type { Toast, ToastKind } from "@/hooks/use-toast";

const toastStyles: Record<ToastKind, string> = {
  error:
    "border-red-500/30 bg-red-950/80 text-red-200 shadow-red-500/10",
  success:
    "border-emerald-500/30 bg-emerald-950/80 text-emerald-200 shadow-emerald-500/10",
  info: "border-white/10 bg-surface/90 text-slate-200 shadow-white/5",
};

type ToastViewportProps = {
  toasts: Toast[];
  onDismiss: (id: string) => void;
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-4 z-50 grid gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto mx-auto flex w-full max-w-md items-center
            justify-between gap-3 rounded-xl border px-4 py-3 text-sm
            shadow-lg backdrop-blur-xl animate-toast-in
            ${toastStyles[toast.kind]}
          `}
        >
          <span className="font-medium">{toast.text}</span>
          <button
            aria-label="Dismiss notification"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg
                       opacity-60 transition-opacity hover:opacity-100"
            onClick={() => onDismiss(toast.id)}
            type="button"
          >
            <X aria-hidden="true" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
