// =============================================================================
// Loading Boundary
// =============================================================================
// Renders automatically while Server Components are fetching data.

import { ColumnSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Render 3 skeleton columns to match the layout */}
      <ColumnSkeleton />
      <div className="hidden lg:block"><ColumnSkeleton /></div>
      <div className="hidden lg:block"><ColumnSkeleton /></div>
    </div>
  );
}
