import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function BillRequestsLoading() {
  return (
    <div role="status" aria-label="Loading bill requests" className="space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap justify-between gap-4">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
      <span className="sr-only">Loading bill requests</span>
    </div>
  );
}
