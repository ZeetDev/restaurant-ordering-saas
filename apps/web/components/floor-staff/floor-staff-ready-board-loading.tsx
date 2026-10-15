import { Skeleton } from "@workspace/ui/components/skeleton";

import styles from "./floor-staff-ready-board.module.css";

export function FloorStaffReadyBoardLoading() {
  return (
    <div role="status" aria-label="Loading ready orders" className="p-5 sm:p-6">
      <span className="sr-only">Loading ready orders…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.toolbar}>
          <div className="space-y-2">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className={styles.search}>
            <Skeleton className="h-(--height-md) w-full rounded-full" />
          </div>
        </div>
        <div className={styles.mobileFilters}>
          <Skeleton className="h-(--height-sm) w-72 max-w-full rounded-full" />
        </div>
        <div className={styles.board}>
          {[0, 1, 2].map((column) => (
            <div key={column} className={styles.lane} data-selected={column === 0}>
              <div className={styles.laneHeader}>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-3 w-36" />
                </div>
              </div>
              <div className={styles.laneBody}>
                <div className={styles.ticketStack}>
                  <Skeleton className="h-56 rounded-card" />
                  {column !== 1 ? <Skeleton className="h-44 rounded-card" /> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
