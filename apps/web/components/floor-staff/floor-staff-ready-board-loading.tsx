import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-ready-board.module.css";

export function FloorStaffReadyBoardLoading() {
  return (
    <div role="status" aria-label="Loading delivery orders" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading delivery orders…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.toolbar}>
          <Skeleton className="h-12 w-96 max-w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
        <div className={styles.queueContext}>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className={styles.queue}>
          <div className={styles.columnLabels}>
            <span>Table & order</span>
            <span>Items to deliver</span>
            <span>Ready for</span>
            <span />
          </div>
          <div className="divide-y divide-border">
            {[0, 1, 2].map((row) => (
              <div key={row} className={styles.row}>
                <div className="space-y-2">
                  <Skeleton className="h-7 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <div className={styles.items}>
                  <div className="space-y-2">
                    {[0, 1].map((item) => (
                      <div key={item} className="flex items-center gap-3">
                        <Skeleton className="size-12 shrink-0 rounded-inset" />
                        <Skeleton className="h-5 w-44 max-w-full" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className={styles.timing}>
                  <Skeleton className="h-7 w-20 rounded-full" />
                  <Skeleton className="mt-2 h-4 w-28" />
                </div>
                <div className={styles.actions}>
                  <Skeleton className="h-10 w-20" />
                  <Skeleton className="h-12 w-36 max-w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
