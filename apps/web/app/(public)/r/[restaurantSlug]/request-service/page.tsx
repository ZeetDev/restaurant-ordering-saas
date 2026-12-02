import { pageMetadata } from "@/lib/page-metadata";

import { CustomerServiceScreen } from "@/components/customer/customer-service-screen";

import { guestServiceTemplates } from "@/data/static/guest-services";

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
  const initialServiceId = guestServiceTemplates.find(
    (service) => service.id === requestedService,
  )?.id;
  return (
    <CustomerServiceScreen
      key={initialServiceId}
      restaurantSlug={restaurantSlug}
      initialServiceId={initialServiceId}
    />
  );
}
