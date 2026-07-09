import { create } from "zustand";

export type ToastKind = "error" | "success" | "info";

export type ToastMessage = {
  id: string;
  kind: ToastKind;
  text: string;
};

type ToastState = {
  toasts: ToastMessage[];
  pushToast: (text: string, kind?: ToastKind) => void;
  dismissToast: (id: string) => void;
};

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  pushToast: (text, kind = "info") => {
    const id = crypto.randomUUID();
    set((state) => ({
      toasts: [...state.toasts, { id, kind, text }].slice(-3),
    }));

    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      }));
    }, 3200);
  },
  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },
}));
