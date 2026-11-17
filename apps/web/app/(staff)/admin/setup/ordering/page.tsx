import { pageMetadata } from "@/lib/page-metadata";

import { AdminOrderingRules } from "@/components/admin/admin-setup-editors";
export const metadata = pageMetadata("Ordering & visit rules", "Admin");

export default function AdminRulesPage() {
  return <AdminOrderingRules />;
}
