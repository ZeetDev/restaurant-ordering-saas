import { pageMetadata } from "@/lib/page-metadata";

import { FloorStaffOrderOutcomes } from "@/components/floor-staff/floor-staff-order-outcomes";

import { restaurantPreviewSeed } from "@/data/static/restaurant-preview";

export const metadata = pageMetadata("Order outcome previews", "Floor Service");

export default async function FloorDesignStatesPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string | string[] }>;
}) {
  const { table } = await searchParams;
  const returnTable = restaurantPreviewSeed().tables.find(
    (entry) => String(entry.number) === table,
  )?.number;
  return <FloorStaffOrderOutcomes returnTable={returnTable} />;
}
