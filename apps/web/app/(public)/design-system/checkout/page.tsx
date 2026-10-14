import { notFound } from "next/navigation";

import { CustomerCheckoutPreviewScreen } from "@/components/customer/customer-checkout-preview-screen";

export default function CustomerCheckoutPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <CustomerCheckoutPreviewScreen />;
}
