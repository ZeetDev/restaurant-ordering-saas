import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { AuthShell } from "./auth-shell";

export function AuthLoading() {
  return (
    <AuthShell>
      <div role="status" aria-label="Loading account screen" className="grid gap-5">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <span className="sr-only">Loading account screen…</span>
      </div>
    </AuthShell>
  );
}
