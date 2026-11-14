import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function BillRequestsLoading() {
  return (
    <div role="status" aria-label="Loading bill requests" className="space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap justify-between gap-4">
        <Skeleton className="h-12 w-80 max-w-full rounded-control" />
        <Skeleton className="h-12 w-96 max-w-full rounded-control" />
      </div>
      <Skeleton className="h-5 w-64 max-w-full" />
      <Skeleton className="h-96 rounded-card" />
      <span className="sr-only">Loading bill requests</span>
    </div>
  );
}
