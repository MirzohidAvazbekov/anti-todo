import { useEffect } from "react";

type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  initData?: string;
  platform?: string;
  version?: string;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy") => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    selectionChanged: () => void;
  };
  colorScheme?: "light" | "dark";
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function useTelegramTheme() {
  useEffect(() => {
    const webApp = window.Telegram?.WebApp;

    if (!webApp) {
      return;
    }

    try {
      webApp.ready();
      webApp.expand();
    } catch (error) {
      console.error("Telegram WebApp initialization failed", error);
    }

    const backgroundColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--tg-theme-bg-color")
      .trim();

    if (backgroundColor) {
      webApp.setBackgroundColor?.(backgroundColor);
      webApp.setHeaderColor?.(backgroundColor);
    }
  }, []);
}
