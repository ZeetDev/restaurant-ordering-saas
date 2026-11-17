import { pageMetadata } from "@/lib/page-metadata";

import { AdminTableEditor } from "@/components/admin/admin-table-editor";
export const metadata = pageMetadata("Add table", "Admin");

export default function NewTablePage() {
  return <AdminTableEditor />;
}
