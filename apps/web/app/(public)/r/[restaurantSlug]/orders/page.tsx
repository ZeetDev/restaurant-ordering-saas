import { CustomerOrdersScreen } from "@/components/customer/customer-orders-screen";

export default async function CustomerOrdersPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerOrdersScreen restaurantSlug={restaurantSlug} />;
}
