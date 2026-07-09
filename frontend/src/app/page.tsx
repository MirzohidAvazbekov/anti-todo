// =============================================================================
// Home Page (Server Component)
// =============================================================================
// This component fetches the initial state securely on the server and passes
// it to the client component (TaskBoard). This ensures SEO (if applicable) and
// eliminates initial loading waterfalls on the client.

import { Suspense } from "react";
import { getTasks } from "@/lib/actions";
import { TaskBoard } from "@/components/task-board";
import { ColumnSkeleton } from "@/components/skeleton";

export const dynamic = "force-dynamic"; // Ensure fresh data on each request

export default async function Home() {
  // Fetch tasks on the server.
  // We can await this directly; if it fails, error.tsx will catch it.
  const tasks = await getTasks();

  return (
    <div className="flex flex-col gap-6">
      {/* 
        Suspense boundary is mostly for streaming, but since we await 
        getTasks() above, loading.tsx handles the initial page load state.
      */}
      <Suspense fallback={<ColumnSkeleton />}>
        <TaskBoard initialTasks={tasks} />
      </Suspense>
    </div>
  );
}
