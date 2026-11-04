import { CashierCounterTokens } from "@/components/cashier/cashier-counter-tokens";
export default async function CounterTokensPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <CashierCounterTokens key={token ?? "queue"} initialTokenId={token} />;
}
