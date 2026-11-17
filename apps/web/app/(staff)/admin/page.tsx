import { pageMetadata } from "@/lib/page-metadata";

import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata = pageMetadata("Dashboard", "Admin");

export default function AdminPage() {
  return <AdminDashboard />;
}
