import { pageMetadata } from "@/lib/page-metadata";

import { CustomerOrdersScreen } from "@/components/customer/customer-orders-screen";

export const metadata = pageMetadata("Your orders", "Customer ordering");

export default async function CustomerOrdersPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerOrdersScreen restaurantSlug={restaurantSlug} />;
}
