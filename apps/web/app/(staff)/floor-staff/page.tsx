import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffDashboard } from "@/components/floor-staff/floor-staff-dashboard";

export const metadata = pageMetadata("Dashboard", "Floor Service");

export default function FloorStaffPage() {
  return <FloorStaffDashboard />;
}
