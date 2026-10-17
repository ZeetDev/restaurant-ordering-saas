import { FloorStaffOrderOutcomes } from "@/components/floor-staff/floor-staff-order-outcomes";

import { floorDashboardTables } from "@/data/static/floor-staff-dashboard";

export default async function FloorDesignStatesPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string | string[] }>;
}) {
  const { table } = await searchParams;
  const returnTable = floorDashboardTables.find((entry) => String(entry.number) === table)?.number;
  return <FloorStaffOrderOutcomes returnTable={returnTable} />;
}
