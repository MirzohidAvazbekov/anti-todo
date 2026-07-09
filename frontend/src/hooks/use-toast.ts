// =============================================================================
// Toast Hook — Lightweight notification system
// =============================================================================
// Uses React state instead of Zustand since we're in Server Components world.
// Provides auto-dismiss with configurable duration.

"use client";

import { useState, useCallback, useRef } from "react";

export type ToastKind = "error" | "success" | "info";

export type Toast = {
  id: string;
  kind: ToastKind;
  text: string;
};

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const pushToast = useCallback(
    (text: string, kind: ToastKind = "info", durationMs = 3200) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, kind, text }].slice(-3));

      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timersRef.current.delete(id);
      }, durationMs);

      timersRef.current.set(id, timer);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  return { toasts, pushToast, dismissToast };
}
