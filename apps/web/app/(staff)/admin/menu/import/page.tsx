import { pageMetadata } from "@/lib/page-metadata";

import { AdminImport } from "@/components/admin/admin-import";
export const metadata = pageMetadata("Menu import", "Admin");

export default function ImportPage() {
  return <AdminImport />;
}
