import { pageMetadata } from "@/lib/page-metadata";

import { CustomerBillScreen } from "@/components/customer/customer-bill-screen";

export const metadata = pageMetadata("Table bill", "Customer ordering");

export default async function CustomerBillPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerBillScreen restaurantSlug={restaurantSlug} />;
}
