import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function CashierLoading() {
  return (
    <div
      role="status"
      aria-label="Loading cashier dashboard"
      className="space-y-6 p-5 sm:p-6 lg:p-8"
    >
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((key) => (
          <Skeleton key={key} className="h-32 rounded-card" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-4">
        <Skeleton className="h-96 rounded-card xl:col-span-3" />
        <Skeleton className="h-96 rounded-card" />
      </div>
      <span className="sr-only">Loading cashier dashboard</span>
    </div>
  );
}
