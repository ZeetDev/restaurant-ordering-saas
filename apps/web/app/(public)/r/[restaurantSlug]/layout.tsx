import type { ReactNode } from "react";

import { CustomerVisitGate } from "@/components/customer/customer-visit-gate";

export default async function CustomerRestaurantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return <CustomerVisitGate restaurantSlug={restaurantSlug}>{children}</CustomerVisitGate>;
}
