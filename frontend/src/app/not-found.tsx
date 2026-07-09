// =============================================================================
// Not Found (404)
// =============================================================================

import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center animate-fade-in">
      <FileQuestion className="mb-4 h-16 w-16 text-muted/50" />
      <h2 className="mb-2 text-2xl font-bold text-slate-100">Page Not Found</h2>
      <p className="mb-6 text-muted">
        The resource you requested could not be located.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-surface px-6 py-3 font-semibold text-slate-200 transition-colors hover:bg-white/10"
      >
        Return Home
      </Link>
    </div>
  );
}
