import { Skeleton } from "@workspace/ui/components/skeleton";

export default function BillRequestsLoading() {
  return (
    <div role="status" aria-label="Loading bill requests" className="space-y-6 p-5 sm:p-6 lg:p-8">
      <Skeleton className="h-14 rounded-control" />
      <Skeleton className="h-20 rounded-card" />
      <Skeleton className="h-96 rounded-card" />
      <span className="sr-only">Loading bill requests</span>
    </div>
  );
}
