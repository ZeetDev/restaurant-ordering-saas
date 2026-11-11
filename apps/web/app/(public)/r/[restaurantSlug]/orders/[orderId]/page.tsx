import { pageMetadata } from "@/lib/page-metadata";

import { CustomerOrderScreen } from "@/components/customer/customer-orders-screen";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ restaurantSlug: string; orderId: string }>;
}) {
  const { orderId } = await params;
  return pageMetadata(`Order ${orderId}`, "Customer ordering");
}

export default async function CustomerOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string; orderId: string }>;
  searchParams: Promise<{ confirmed?: string }>;
}) {
  const [{ restaurantSlug, orderId }, query] = await Promise.all([params, searchParams]);
  return (
    <CustomerOrderScreen
      restaurantSlug={restaurantSlug}
      orderId={orderId}
      confirmed={query.confirmed === "1"}
    />
  );
}
