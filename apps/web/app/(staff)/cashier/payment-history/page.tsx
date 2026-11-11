import { pageMetadata } from "@/lib/page-metadata";

import { CashierPaymentHistory } from "@/components/cashier/cashier-payment-history";

export const metadata = pageMetadata("Payment history", "Cashier");

export default async function PaymentHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ receipt?: string | string[] }>;
}) {
  const { receipt } = await searchParams;
  return (
    <CashierPaymentHistory initialReceiptId={typeof receipt === "string" ? receipt : undefined} />
  );
}
