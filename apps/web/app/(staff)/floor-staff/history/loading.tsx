import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-history.module.css";

export default function FloorHistoryLoading() {
  return (
    <section role="status" aria-label="Loading service history" className="p-5 sm:p-6 lg:p-8">
      <span className="sr-only">Loading floor activity and filters…</span>
      <div className={styles.surface} aria-hidden="true">
        <div className={styles.heading}>
          <div className="space-y-3">
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </div>
          <Skeleton></Skeleton>
        </div>
        <div className={styles.categoryBar}>
          <Skeleton></Skeleton>
        </div>
        <div className={styles.filters}>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
        <div className={styles.ledger}>
          <div className={styles.dayHeading}>
            <Skeleton></Skeleton>
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className={`${styles.recordRow} border-b border-border`}>
              <Skeleton></Skeleton>
              <div className={styles.activity}>
                <Skeleton></Skeleton>
                <div className="w-full space-y-2">
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
              </div>
              <Skeleton></Skeleton>
              <Skeleton></Skeleton>
              <Skeleton></Skeleton>
            </div>
          ))}
          <div className={styles.pagination}>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </div>
        </div>
      </div>
    </section>
  );
}
