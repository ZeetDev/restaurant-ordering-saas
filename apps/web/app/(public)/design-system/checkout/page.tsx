import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { CustomerCheckoutPreviewScreen } from "@/components/customer/customer-checkout-preview-screen";

import { customerDesignPreview } from "@/data/static/customer-design-preview";

export const metadata = pageMetadata("Checkout & visit previews", "Design system");

export default function CustomerCheckoutPreviewPage() {
  if (!customerDesignPreview && process.env.NODE_ENV === "production") notFound();
  return <CustomerCheckoutPreviewScreen />;
}
