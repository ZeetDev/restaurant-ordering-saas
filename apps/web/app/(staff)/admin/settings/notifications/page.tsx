import { pageMetadata } from "@/lib/page-metadata";

import { AdminNotificationsDevices } from "@/components/admin/admin-setup-editors";
export const metadata = pageMetadata("Notifications & devices", "Admin");

export default function AdminNotificationsPage() {
  return <AdminNotificationsDevices />;
}
