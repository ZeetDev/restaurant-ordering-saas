import { CustomerServiceScreen } from "@/components/customer/customer-service-screen";

export default async function CustomerServicePage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerServiceScreen restaurantSlug={restaurantSlug} />;
}
