import { notFound } from "next/navigation";

import { CustomerCheckoutPreviewScreen } from "@/components/customer/customer-checkout-preview-screen";

import { customerDesignPreview } from "@/data/static/customer-design-preview";

export default function CustomerCheckoutPreviewPage() {
  if (!customerDesignPreview && process.env.NODE_ENV === "production") notFound();
  return <CustomerCheckoutPreviewScreen />;
}
