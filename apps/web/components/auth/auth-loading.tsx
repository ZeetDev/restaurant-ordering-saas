import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { AuthShell } from "./auth-shell";

export function AuthLoading() {
  return (
    <AuthShell>
      <div role="status" aria-label="Loading account screen" className="grid gap-5">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="mt-3 h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-10 w-full rounded-full" />
        <span className="sr-only">Loading account screen…</span>
      </div>
    </AuthShell>
  );
}
