import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import styles from "@/components/floor-staff/floor-staff-table-visit.module.css";

export default function TableVisitLoading() {
  return (
    <div
      role="status"
      aria-label="Loading table visit"
      className={`${styles.surface} p-5 sm:p-6 lg:p-8`}
    >
      <span className="sr-only">Loading visit, orders, and running bill…</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
      <Skeleton aria-hidden="true"></Skeleton>
      <div aria-hidden="true" className={styles.layout}>
        <div className="space-y-4">
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
        <div className="space-y-6">
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
      </div>
    </div>
  );
}
