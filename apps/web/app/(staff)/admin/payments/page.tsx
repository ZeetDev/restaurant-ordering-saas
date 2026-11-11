import { pageMetadata } from "@/lib/page-metadata";

import { AdminPayments } from "@/components/admin/admin-payments";
export const metadata = pageMetadata("Payments & daily totals", "Admin");

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ receipt?: string | string[] }>;
}) {
  const { receipt } = await searchParams;
  return (
    <AdminPayments initialReceiptId={Array.isArray(receipt) ? "invalid-selection" : receipt} />
  );
}
