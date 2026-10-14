import { CustomerPaymentScreen } from "@/components/customer/customer-payment-screen";

export default async function CustomerPlaceOrderPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerPaymentScreen restaurantSlug={restaurantSlug} />;
}
