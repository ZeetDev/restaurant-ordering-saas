import { pageMetadata } from "@/lib/page-metadata";

import { AdminMenuManagement } from "@/components/admin/admin-menu-management";

export const metadata = pageMetadata("Menu management", "Admin");

export default function MenuManagementPage() {
  return <AdminMenuManagement />;
}
