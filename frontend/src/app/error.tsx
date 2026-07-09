// =============================================================================
// Error Boundary (Route Level)
// =============================================================================
// Catches errors during Server Component rendering or Client Component runtime
// within the route segment.

"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service in production
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-red-950/20 p-8 text-center animate-fade-in">
      <AlertCircle className="mb-4 h-12 w-12 text-red-500/80" />
      <h2 className="mb-2 text-xl font-bold text-slate-100">
        Something went wrong!
      </h2>
      <p className="mb-6 max-w-md text-sm text-red-200/70">
        {error.message || "An unexpected error occurred while loading the tasks."}
      </p>
      <button
        onClick={() => reset()}
        className="inline-flex items-center gap-2 rounded-xl bg-red-500/10 px-5 py-2.5 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/20 active:scale-95"
      >
        <RefreshCw size={16} />
        Try again
      </button>
    </div>
  );
}
