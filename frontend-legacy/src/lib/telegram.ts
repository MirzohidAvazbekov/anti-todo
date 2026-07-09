export function impactHaptic(style: "light" | "medium" | "heavy" = "light") {
  window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(style);
}

export function notificationHaptic(type: "error" | "success" | "warning") {
  window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(type);
}

export function selectionHaptic() {
  window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
}
