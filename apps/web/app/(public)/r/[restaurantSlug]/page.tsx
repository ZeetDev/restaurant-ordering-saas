import { pageMetadata } from "@/lib/page-metadata";

import { CustomerHomeScreen } from "@/components/customer/customer-home-screen";

import { customerMenu } from "@/data/static/customer-menu";

export const metadata = pageMetadata("Home", "Customer ordering");

export default async function CustomerOrderingHomePage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;

  return <CustomerHomeScreen data={customerMenu} restaurantSlug={restaurantSlug} />;
}
