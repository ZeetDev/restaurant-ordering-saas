import { pageMetadata } from "@/lib/page-metadata";

import { AdminTableEditor } from "@/components/admin/admin-table-editor";
export async function generateMetadata({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params;
  return pageMetadata(`Table ${table}`, "Admin");
}

export default async function TableEditPage({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params;
  return <AdminTableEditor number={/^\d+$/.test(table) ? Number(table) : -1} />;
}
