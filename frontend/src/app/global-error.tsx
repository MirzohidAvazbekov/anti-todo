// =============================================================================
// Global Error Boundary
// =============================================================================
// Catches errors in root layout.tsx and provides a fallback UI. Must render
// its own <html> and <body> tags.

"use client";

import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#0f1115] text-slate-100">
        <div className="text-center p-6">
          <AlertTriangle className="mx-auto mb-4 h-16 w-16 text-amber-500" />
          <h2 className="mb-3 text-2xl font-bold">Critical Application Error</h2>
          <p className="mb-6 text-slate-400">{error.message || "A fatal error occurred."}</p>
          <button
            onClick={() => reset()}
            className="rounded-xl bg-amber-500/20 px-6 py-3 font-semibold text-amber-400 hover:bg-amber-500/30"
          >
            Recover Application
          </button>
        </div>
      </body>
    </html>
  );
}
