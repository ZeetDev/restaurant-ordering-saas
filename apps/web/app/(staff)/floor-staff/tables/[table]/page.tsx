import { notFound } from "next/navigation";

import { FloorStaffTableVisit } from "@/components/floor-staff/floor-staff-table-visit";

import { floorDashboardTables } from "@/data/static/floor-staff-dashboard";

export default async function FloorTableVisitPage({
  params,
}: {
  params: Promise<{ table: string }>;
}) {
  const { table } = await params;
  const number = Number(table);
  if (!floorDashboardTables.some((entry) => String(entry.number) === table)) notFound();
  return <FloorStaffTableVisit tableNumber={number} />;
}
