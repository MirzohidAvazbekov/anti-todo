export function TelegramDebugPanel() {
  const webApp = window.Telegram?.WebApp;
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "not configured";

  return (
    <section className="rounded-lg bg-tg-secondary p-3 text-sm shadow-soft">
      <div className="font-semibold">Runtime Diagnostics</div>
      <dl className="mt-2 grid gap-1 text-tg-hint">
        <div className="flex justify-between gap-3">
          <dt>Telegram SDK Loaded</dt>
          <dd className="font-medium text-tg-text">{webApp ? "Yes" : "No"}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>initData Present</dt>
          <dd className="font-medium text-tg-text">
            {webApp?.initData ? "Yes" : "No"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Platform</dt>
          <dd className="font-medium text-tg-text">
            {webApp?.platform ?? "unknown"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>API Base URL</dt>
          <dd className="max-w-48 truncate font-medium text-tg-text">
            {apiBaseUrl}
          </dd>
        </div>
      </dl>
    </section>
  );
}
