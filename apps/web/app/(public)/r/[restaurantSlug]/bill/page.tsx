import { CustomerBillScreen } from "@/components/customer/customer-bill-screen";

export default async function CustomerBillPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerBillScreen restaurantSlug={restaurantSlug} />;
}
