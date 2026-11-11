import { pageMetadata } from "@/lib/page-metadata";

import { CashierCounterTokens } from "@/components/cashier/cashier-counter-tokens";
export const metadata = pageMetadata("Counter tokens", "Cashier");

export default async function CounterTokensPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <CashierCounterTokens key={token ?? "queue"} initialTokenId={token} />;
}
