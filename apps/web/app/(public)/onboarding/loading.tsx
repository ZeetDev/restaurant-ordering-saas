import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { OwnerSetupFrame } from "@/components/owner/owner-setup-frame";
export default function Loading() {
  return (
    <OwnerSetupFrame>
      <div className="grid gap-5" role="status" aria-label="Loading restaurant setup">
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    </OwnerSetupFrame>
  );
}
