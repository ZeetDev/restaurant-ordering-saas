import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { AuthShell } from "./auth-shell";

export function AuthLoading() {
  return (
    <AuthShell>
      <div role="status" aria-label="Loading account screen" className="grid gap-5">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-12" />
        <Skeleton className="mt-3 h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-14 rounded-control" />
        <span className="sr-only">Loading account screen…</span>
      </div>
    </AuthShell>
  );
}
