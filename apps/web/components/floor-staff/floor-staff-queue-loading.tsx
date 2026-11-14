import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-bill-queue.module.css";

export function FloorStaffQueueLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">{label}…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.toolbar}>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
        <div className={styles.queueContext}>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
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
                  <Skeleton></Skeleton>
                  <div className="w-full space-y-2">
                    <Skeleton></Skeleton>
                    <Skeleton></Skeleton>
                    <Skeleton></Skeleton>
                  </div>
                </div>
                <div className={styles.serviceStatus}>
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
                <Skeleton></Skeleton>
                <Skeleton></Skeleton>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
