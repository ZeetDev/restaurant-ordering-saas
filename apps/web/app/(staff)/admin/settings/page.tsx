import { pageMetadata } from "@/lib/page-metadata";

import { AdminSettingsOverview } from "@/components/admin/admin-settings-overview";
export const metadata = pageMetadata("Settings", "Admin");

export default function AdminSettingsPage() {
  return <AdminSettingsOverview />;
}
