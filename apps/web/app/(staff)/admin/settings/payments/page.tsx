import { pageMetadata } from "@/lib/page-metadata";

import { AdminBillingSettingsScreen } from "@/components/admin/admin-billing-settings";
export const metadata = pageMetadata("Payment & bill settings", "Admin");

export default function AdminBillingPage() {
  return <AdminBillingSettingsScreen />;
}
