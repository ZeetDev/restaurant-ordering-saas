import { Skeleton } from "@workspace/ui/components/skeleton";

import styles from "./floor-staff-ready-board.module.css";

export function FloorStaffReadyBoardLoading() {
  return (
    <div role="status" aria-label="Loading ready orders" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading ready orders…</span>
      <div className={`${styles.surface} space-y-6`} aria-hidden="true">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-3">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <Skeleton className="h-9 w-44 rounded-full" />
        </div>
        <Skeleton className="h-(--height-md) w-full rounded-full sm:w-80" />
        <div className={styles.board}>
          {[0, 1, 2].map((column) => (
            <div key={column} className={styles.lane} data-selected={column === 0}>
              <div className="mb-4 flex items-center gap-3 border-b border-border px-1 pt-1 pb-4">
                <Skeleton className="size-5 rounded-sm" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-3 w-36" />
                </div>
              </div>
              <div className="space-y-3">
                <Skeleton className="h-64 rounded-card" />
                {column !== 1 ? <Skeleton className="h-56 rounded-card" /> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
