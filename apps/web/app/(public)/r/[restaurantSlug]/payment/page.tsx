import { CustomerPaymentScreen } from "@/components/customer/customer-payment-screen";

export default async function CustomerPaymentPage({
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
