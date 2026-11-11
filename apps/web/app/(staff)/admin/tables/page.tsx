import { pageMetadata } from "@/lib/page-metadata";

import { AdminTables } from "@/components/admin/admin-tables";
export const metadata = pageMetadata("Tables & QR", "Admin");

export default function TablesPage() {
  return <AdminTables />;
}
