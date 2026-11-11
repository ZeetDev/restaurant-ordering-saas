import { tablePrintSelection } from "@/lib/admin-access";
import { pageMetadata } from "@/lib/page-metadata";

import { AdminTablePrint } from "@/components/admin/admin-table-print";
export const metadata = pageMetadata("Print table QR codes", "Admin");

export default async function PrintPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string | string[]; tables?: string | string[] }>;
}) {
  const { table, tables } = await searchParams;
  return <AdminTablePrint selectedNumbers={tablePrintSelection(table, tables)} />;
}
