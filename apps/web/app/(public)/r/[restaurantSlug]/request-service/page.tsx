import { CustomerServiceScreen } from "@/components/customer/customer-service-screen";

import { customerServiceOptions } from "@/data/static/customer-home";

export default async function CustomerServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string }>;
  searchParams: Promise<{ request?: string | string[] }>;
}) {
  const { restaurantSlug } = await params;
  const { request } = await searchParams;
  const initialRequest =
    customerServiceOptions.find((option) => option.id === request)?.id ?? "staff";
  return <CustomerServiceScreen restaurantSlug={restaurantSlug} initialRequest={initialRequest} />;
}
