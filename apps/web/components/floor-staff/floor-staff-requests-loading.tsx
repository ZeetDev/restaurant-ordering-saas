import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-requests-queue.module.css";

export function FloorStaffRequestsLoading() {
  return (
    <div role="status" aria-label="Loading service requests" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading service requests…</span>
      <div aria-hidden="true" className={styles.surface}>
        <div className={styles.toolbar}>
          <Skeleton className="h-12 w-72 max-w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
        <div className={styles.queueContext}>
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className={styles.queue}>
          <div className={styles.columnLabels}>
            <span>Table</span>
            <span>Guest request</span>
            <span>Waiting</span>
            <span />
          </div>
          <div className="divide-y divide-border">
            {[0, 1, 2].map((row) => (
              <div key={row} className={styles.row}>
                <Skeleton className="h-12 w-24" />
                <div className={styles.request}>
                  <Skeleton className="size-13 shrink-0 rounded-inset" />
                  <div className="w-full space-y-2">
                    <Skeleton className="h-5 w-40 max-w-full" />
                    <Skeleton className="h-4 w-56 max-w-full" />
                  </div>
                </div>
                <Skeleton className={`${styles.timing} h-7 w-20 rounded-full`} />
                <Skeleton className={`${styles.action} h-12 w-full rounded-full`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
