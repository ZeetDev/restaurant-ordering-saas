import { Skeleton } from "@workspace/ui/components/skeleton";

export default function TableVisitLoading() {
  return (
    <div role="status" aria-label="Loading table visit" className="space-y-6 p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading visit, orders, and running bill…</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-11 w-44 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-full max-w-sm" />
      </div>
      <div aria-hidden="true" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}
