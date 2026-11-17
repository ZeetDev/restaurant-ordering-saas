import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffTableVisit } from "@/components/floor-staff/floor-staff-table-visit";

import { restaurantPreviewSeed } from "@/data/static/restaurant-preview";

export async function generateMetadata({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params;
  return pageMetadata(`Table ${table}`, "Floor Service");
}

export default async function FloorTableVisitPage({
  params,
}: {
  params: Promise<{ table: string }>;
}) {
  const { table } = await params;
  const number = Number(table);
  if (!restaurantPreviewSeed().tables.some((entry) => String(entry.number) === table)) notFound();
  return <FloorStaffTableVisit tableNumber={number} />;
}
