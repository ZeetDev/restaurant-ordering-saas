import { Card, CardContent, CardHeader } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";

export default function ReadyToServeLoading() {
  return (
    <div role="status" aria-label="Loading service queue" className="space-y-6 p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading ready orders and deliveries…</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-full max-w-lg" />
        <Skeleton className="h-14 w-full rounded-inset" />
      </div>
      <Card aria-hidden="true" className="rounded-card ring-border">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-5 w-full max-w-md" />
        </CardHeader>
        <CardContent>
          <Skeleton className="mb-5 h-12 w-full max-w-sm rounded-full" />
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-72 rounded-inset" />
            <Skeleton className="h-72 rounded-inset" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
