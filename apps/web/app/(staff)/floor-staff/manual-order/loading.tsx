import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-manual-order.module.css";

export default function ManualOrderLoading() {
  return (
    <div role="status" aria-label="Loading manual order" className={styles.page}>
      <span className="sr-only">Loading manual order…</span>
      <div aria-hidden="true" className={styles.tableContext}>
        <Skeleton className="h-16 w-64 max-w-full rounded-inset" />
        <Skeleton className="h-6 w-48 max-w-full" />
      </div>
      <div aria-hidden="true" className={styles.layout}>
        <div className="space-y-5">
          <Skeleton className="h-12 w-full rounded-full" />
          <Skeleton className="h-11 w-80 max-w-full rounded-full" />
          <div className={styles.menu}>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className={styles.menuRow}>
                <Skeleton className={`${styles.menuImage} rounded-inset`} />
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-5 w-40 max-w-full" />
                  <Skeleton className="h-4 w-56 max-w-full" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className={`${styles.menuAction} h-12 w-24 rounded-full`} />
              </div>
            ))}
          </div>
        </div>
        <div className={styles.summary}>
          <div className={styles.summaryHeader}>
            <Skeleton className="h-12 w-48 max-w-full" />
          </div>
          <div className={styles.empty}>
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="mt-4 h-5 w-48 max-w-full" />
            <Skeleton className="mt-2 h-4 w-56 max-w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
