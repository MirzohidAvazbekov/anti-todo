import { X } from "lucide-react";

import { useToastStore } from "../store/toastStore";

const toastStyles = {
  error: "border-red-400/40 bg-red-500/15 text-red-100",
  success: "border-emerald-400/40 bg-emerald-500/15 text-emerald-100",
  info: "border-white/10 bg-tg-secondary text-tg-text",
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-4 z-50 grid gap-2">
      {toasts.map((toast) => (
        <div
          className={`pointer-events-auto mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm shadow-soft backdrop-blur transition-all ${toastStyles[toast.kind]}`}
          key={toast.id}
        >
          <span>{toast.text}</span>
          <button
            aria-label="Dismiss notification"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md opacity-80"
            onClick={() => dismissToast(toast.id)}
            type="button"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
