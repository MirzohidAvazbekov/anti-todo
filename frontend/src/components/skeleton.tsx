// =============================================================================
// Skeleton Loader — Pulsing card placeholders for loading states
// =============================================================================

export function ColumnSkeleton() {
  return (
    <div className="grid gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-white/[0.04] bg-background p-4 shadow-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-3/4 animate-skeleton-pulse rounded-lg bg-white/[0.06]" />
              <div className="h-3 w-full animate-skeleton-pulse rounded-lg bg-white/[0.04]" />
              <div className="h-3 w-2/3 animate-skeleton-pulse rounded-lg bg-white/[0.04]" />
            </div>
            <div className="h-6 w-14 animate-skeleton-pulse rounded-full bg-white/[0.06]" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="h-8 animate-skeleton-pulse rounded-lg bg-white/[0.04]" />
            <div className="h-8 animate-skeleton-pulse rounded-lg bg-white/[0.04]" />
            <div className="h-8 animate-skeleton-pulse rounded-lg bg-white/[0.04]" />
          </div>
        </div>
      ))}
    </div>
  );
}
