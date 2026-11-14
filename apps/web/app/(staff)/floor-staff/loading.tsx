import { Card, CardContent, CardHeader } from "@workspace/ui/components/m3e/card";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function FloorStaffLoading() {
  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8" role="status" aria-label="Loading floor service">
      <span className="sr-only">Loading tables and service tasks…</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
      <div aria-hidden="true" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="rounded-card ring-border">
          <CardHeader>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="mb-4 h-12 rounded-full" />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-48 rounded-inset" />
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      </div>
    </div>
  );
}
