import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "./floor-staff-ready-board.module.css";

export function FloorStaffReadyBoardLoading() {
  return (
    <div role="status" aria-label="Loading delivery orders" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading delivery orders…</span>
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
            <span>Table & order</span>
            <span>Items to deliver</span>
            <span>Ready for</span>
            <span />
          </div>
          <div className="divide-y divide-border">
            {[0, 1, 2].map((row) => (
              <div key={row} className={styles.row}>
                <div className="space-y-2">
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
                <div className={styles.items}>
                  <div className="space-y-2">
                    {[0, 1].map((item) => (
                      <div key={item} className="flex items-center gap-3">
                        <Skeleton></Skeleton>
                        <Skeleton></Skeleton>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={styles.timing}>
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
                <div className={styles.actions}>
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
