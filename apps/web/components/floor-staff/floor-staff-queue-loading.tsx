import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";

export function FloorStaffQueueLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-6 p-5 sm:p-6 lg:p-8">
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-inset" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </div>
      <Card aria-hidden="true" className="rounded-card ring-border">
        <CardContent>
          <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row">
            <Skeleton className="h-12 w-full max-w-sm rounded-full" />
            <Skeleton className="h-12 w-full max-w-sm rounded-full" />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-72 rounded-inset" />
            <Skeleton className="h-72 rounded-inset" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
