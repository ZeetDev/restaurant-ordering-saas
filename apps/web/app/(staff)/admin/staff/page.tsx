import { pageMetadata } from "@/lib/page-metadata";

import { AdminStaff } from "@/components/admin/admin-staff";

export const metadata = pageMetadata("Staff & access", "Admin");

export default function StaffManagementPage() {
  return <AdminStaff />;
}
