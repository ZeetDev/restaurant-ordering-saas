import { CashierBillRequests } from "@/components/cashier/cashier-bill-requests";

export default async function CashierBillRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ bill?: string | string[] }>;
}) {
  const { bill } = await searchParams;
  return <CashierBillRequests initialBillId={typeof bill === "string" ? bill : undefined} />;
}
