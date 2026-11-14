import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-table-visit.module.css";

export default function TableVisitLoading() {
  return (
    <div
      role="status"
      aria-label="Loading table visit"
      className={`${styles.surface} p-5 sm:p-6 lg:p-8`}
    >
      <span className="sr-only">Loading visit, orders, and running bill…</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-11 w-44 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-full max-w-sm" />
      </div>
      <Skeleton aria-hidden="true" className="h-16 w-full" />
      <div aria-hidden="true" className={styles.layout}>
        <div className="space-y-4">
          <Skeleton className="h-12 w-72 max-w-full rounded-full" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-48 rounded-card" />
          <Skeleton className="h-48 rounded-card" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    </div>
  );
}
