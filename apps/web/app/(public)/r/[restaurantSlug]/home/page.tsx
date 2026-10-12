import { CustomerHomeScreen } from "@/components/customer/customer-home-screen";

export default async function CustomerHomePage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerHomeScreen restaurantSlug={restaurantSlug} />;
}
