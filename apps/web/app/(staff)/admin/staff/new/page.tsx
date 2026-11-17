import { pageMetadata } from "@/lib/page-metadata";

import { AdminStaffEditor } from "@/components/admin/admin-staff-editor";
export const metadata = pageMetadata("Add staff member", "Admin");

export default function NewStaffPage() {
  return <AdminStaffEditor />;
}
