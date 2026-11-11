import { pageMetadata } from "@/lib/page-metadata";

import { AdminLaunchChecklist } from "@/components/admin/admin-launch-checklist";
export const metadata = pageMetadata("Go-live checklist", "Admin");

export default function AdminChecklistPage() {
  return <AdminLaunchChecklist />;
}
