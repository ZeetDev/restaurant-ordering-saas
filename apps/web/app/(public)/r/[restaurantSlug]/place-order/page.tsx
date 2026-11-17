import { pageMetadata } from "@/lib/page-metadata";

import { CustomerPaymentScreen } from "@/components/customer/customer-payment-screen";

export const metadata = pageMetadata("Order review", "Customer ordering");

export default async function CustomerPlaceOrderPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerPaymentScreen restaurantSlug={restaurantSlug} />;
}
