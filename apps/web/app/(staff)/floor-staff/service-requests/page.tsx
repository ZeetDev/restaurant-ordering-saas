import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffRequestsQueue } from "@/components/floor-staff/floor-staff-requests-queue";

export const metadata = pageMetadata("Service requests", "Floor Service");

export default function ServiceRequestsPage() {
  return <FloorStaffRequestsQueue />;
}
