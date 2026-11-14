import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-history.module.css";

export default function FloorHistoryLoading() {
  return (
    <section role="status" aria-label="Loading service history" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading floor activity and filters…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.heading}>
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-11 w-36 rounded-full" />
        </div>
        <div className={styles.categoryBar}>
          <Skeleton className="h-12 w-full max-w-xl rounded-full" />
        </div>
        <div className={styles.filters}>
          <Skeleton className={`${styles.search} h-12 w-full rounded-full`} />
          <Skeleton className="h-12 w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
        <div className={styles.ledger}>
          <div className={styles.dayHeading}>
            <Skeleton className="h-5 w-32" />
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className={`${styles.recordRow} border-b border-border`}>
              <Skeleton className={`${styles.time} h-5 w-16`} />
              <div className={styles.activity}>
                <Skeleton className="size-10 shrink-0 rounded-inset" />
                <div className="w-full space-y-2">
                  <Skeleton className="h-5 w-40 max-w-full" />
                  <Skeleton className="h-4 w-full max-w-64" />
                </div>
              </div>
              <Skeleton className={`${styles.visit} h-12 w-24`} />
              <Skeleton className={`${styles.outcome} h-7 w-24 rounded-full`} />
              <Skeleton className={`${styles.detailButton} size-11 rounded-full`} />
            </div>
          ))}
          <div className={styles.pagination}>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-11 w-48 rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
