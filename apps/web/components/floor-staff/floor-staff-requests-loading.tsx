import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-requests-queue.module.css";

export function FloorStaffRequestsLoading() {
  return (
    <div role="status" aria-label="Loading service requests" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading service requests…</span>
      <div aria-hidden="true" className={styles.surface}>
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
            <span>Table</span>
            <span>Guest request</span>
            <span>Waiting</span>
            <span />
          </div>
          <div className="divide-y divide-border">
            {[0, 1, 2].map((row) => (
              <div key={row} className={styles.row}>
                <Skeleton></Skeleton>
                <div className={styles.request}>
                  <Skeleton></Skeleton>
                  <div className="w-full space-y-2">
                    <Skeleton></Skeleton>
                    <Skeleton></Skeleton>
                  </div>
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
