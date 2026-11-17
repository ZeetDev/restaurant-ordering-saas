import { pageMetadata } from "@/lib/page-metadata";

import { AdminOrders } from "@/components/admin/admin-orders";
export const metadata = pageMetadata("Orders & history", "Admin");

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  return <AdminOrders initialOrderKey={Array.isArray(order) ? "invalid-selection" : order} />;
}
