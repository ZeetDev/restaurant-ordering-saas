import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffReadyQueue } from "@/components/floor-staff/floor-staff-ready-board";

export const metadata = pageMetadata("Ready to serve", "Floor Service");

export default function ReadyToServePage() {
  return <FloorStaffReadyQueue />;
}
