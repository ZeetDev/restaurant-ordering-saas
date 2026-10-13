import { CustomerPaymentScreen } from "@/components/customer/customer-payment-screen";

import { customerMenu } from "@/data/static/customer-menu";

export default async function CustomerPlaceOrderPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerPaymentScreen data={customerMenu} restaurantSlug={restaurantSlug} />;
}
