import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffBillQueue } from "@/components/floor-staff/floor-staff-queues";

export const metadata = pageMetadata("Bill handoff", "Floor Service");

export default function BillHandoffPage() {
  return <FloorStaffBillQueue />;
}
