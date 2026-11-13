import { notFound } from "next/navigation";

import type { ReactNode } from "react";

import { customerPreviewTableNumber } from "@/lib/customer-table-preview";
import { previewMode } from "@/lib/deployment-mode";

import { CustomerActivityProvider } from "@/components/customer/customer-activity";
import { CustomerVisitGate } from "@/components/customer/customer-visit-gate";

import { customerDesignPreview } from "@/data/static/customer-design-preview";

export default async function CustomerRestaurantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  if (!previewMode) notFound();
  if (!customerDesignPreview && restaurantSlug.startsWith("table-preview-")) notFound();
  try {
    customerPreviewTableNumber(restaurantSlug);
  } catch {
    notFound();
  }
  return (
    <CustomerActivityProvider restaurantSlug={restaurantSlug}>
      <CustomerVisitGate restaurantSlug={restaurantSlug}>{children}</CustomerVisitGate>
    </CustomerActivityProvider>
  );
}
