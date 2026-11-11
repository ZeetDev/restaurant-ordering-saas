import { pageMetadata } from "@/lib/page-metadata";

import { CashierUnpaidVisits } from "@/components/cashier/cashier-unpaid-visits";

export const metadata = pageMetadata("Unpaid visits", "Cashier");

export default async function UnpaidVisitsPage({
  searchParams,
}: {
  searchParams: Promise<{ visit?: string | string[] }>;
}) {
  const { visit } = await searchParams;
  return <CashierUnpaidVisits initialVisitId={typeof visit === "string" ? visit : undefined} />;
}
