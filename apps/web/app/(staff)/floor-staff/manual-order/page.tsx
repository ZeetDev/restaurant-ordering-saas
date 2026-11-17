import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffManualOrder } from "@/components/floor-staff/floor-staff-manual-order";

export const metadata = pageMetadata("Manual order", "Floor Service");

export default function ManualOrderPage() {
  return <FloorStaffManualOrder />;
}
