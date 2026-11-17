import { pageMetadata } from "@/lib/page-metadata";

import { CustomerServiceScreen } from "@/components/customer/customer-service-screen";

import { customerServiceOptions } from "@/data/static/customer-service";

export const metadata = pageMetadata("Request service", "Customer ordering");

export default async function CustomerServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string }>;
  searchParams: Promise<{ request?: string | string[] }>;
}) {
  const { restaurantSlug } = await params;
  const { request } = await searchParams;
  const requestedService = Array.isArray(request) ? request[0] : request;
  const initialRequest =
    customerServiceOptions.find((option) => option.id === requestedService)?.id ?? "staff";
  return <CustomerServiceScreen restaurantSlug={restaurantSlug} initialRequest={initialRequest} />;
}
