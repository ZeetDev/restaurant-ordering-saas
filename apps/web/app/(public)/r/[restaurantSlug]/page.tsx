import { pageMetadata } from "@/lib/page-metadata";

import { CustomerMenuScreen } from "@/components/customer/customer-menu-screen";

import { customerMenu } from "@/data/static/customer-menu";

export const metadata = pageMetadata("Menu", "Customer ordering");

export default async function CustomerOrderingPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;

  return <CustomerMenuScreen data={customerMenu} restaurantSlug={restaurantSlug} />;
}
