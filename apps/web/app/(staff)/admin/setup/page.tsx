import { pageMetadata } from "@/lib/page-metadata";

import { AdminSettingsOverview } from "@/components/admin/admin-settings-overview";
export const metadata = pageMetadata("Restaurant setup", "Admin");

export default function AdminSetupPage() {
  return <AdminSettingsOverview setup />;
}
