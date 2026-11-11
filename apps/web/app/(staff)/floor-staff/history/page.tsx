import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffHistory } from "@/components/floor-staff/floor-staff-history";

export const metadata = pageMetadata("History", "Floor Service");

export default function FloorStaffHistoryPage() {
  return <FloorStaffHistory />;
}
