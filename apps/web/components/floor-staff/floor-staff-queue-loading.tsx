import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-bill-queue.module.css";

export function FloorStaffQueueLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">{label}…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.toolbar}>
          <Skeleton className="h-12 w-80 max-w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
        <div className={styles.queueContext}>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className={styles.queue}>
          <div className={styles.columnLabels}>
            <span>Table & visit</span>
            <span>Service status</span>
            <span>Visit total</span>
            <span />
          </div>
          <div className="divide-y divide-border">
            {[0, 1].map((row) => (
              <div key={row} className={styles.row}>
                <div className={styles.visit}>
                  <Skeleton className="size-12 shrink-0 rounded-inset" />
                  <div className="w-full space-y-2">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-32 max-w-full" />
                  </div>
                </div>
                <div className={styles.serviceStatus}>
                  <Skeleton className="h-7 w-36 rounded-full" />
                  <Skeleton className="mt-2 h-4 w-32" />
                </div>
                <Skeleton className={`${styles.amount} h-7 w-20`} />
                <Skeleton className={`${styles.reviewButton} h-12 rounded-full`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
