import { pageMetadata } from "@/lib/page-metadata";

import { CustomerPaymentScreen } from "@/components/customer/customer-payment-screen";

export const metadata = pageMetadata("Checkout", "Customer ordering");

export default async function CustomerCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string }>;
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const [{ restaurantSlug }, query] = await Promise.all([params, searchParams]);
  const step = Array.isArray(query.step) ? query.step[0] : query.step;
  return <CustomerPaymentScreen restaurantSlug={restaurantSlug} requestedStep={step} />;
}
