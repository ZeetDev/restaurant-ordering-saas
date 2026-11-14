import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-manual-order.module.css";

export default function ManualOrderLoading() {
  return (
    <div role="status" aria-label="Loading manual order" className={styles.page}>
      <span className="sr-only">Loading manual order…</span>
      <div aria-hidden="true" className={styles.tableContext}>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
      <div aria-hidden="true" className={styles.layout}>
        <div className="space-y-5">
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <div className={styles.menu}>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className={styles.menuRow}>
                <Skeleton></Skeleton>
                <div className="min-w-0 space-y-2">
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                  <Skeleton></Skeleton>
                </div>
                <Skeleton></Skeleton>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.summary}>
          <div className={styles.summaryHeader}>
            <Skeleton></Skeleton>
          </div>
          <div className={styles.empty}>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </div>
        </div>
      </div>
    </div>
  );
}
