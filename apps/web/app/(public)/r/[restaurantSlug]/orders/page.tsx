import { CustomerAppShell } from "@workspace/ui/components/app-shell";

import { CustomerBackBar } from "@/components/customer/customer-back-bar";
import { CustomerBottomBar } from "@/components/customer/customer-bottom-bar";

export default async function CustomerOrdersPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return (
    <CustomerAppShell
      header={
        <CustomerBackBar
          pageTitle="Your orders"
          destinationLabel="the menu"
          fallbackHref={`/r/${restaurantSlug}`}
          serviceHref={`/r/${restaurantSlug}/request-service`}
        />
      }
      bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="orders" />}
    >
      <div className="px-5 py-8 sm:px-6">
        <h1 className="text-title font-bold">Customer Orders</h1>
      </div>
    </CustomerAppShell>
  );
}
