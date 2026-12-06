import { Typography } from "@workspace/ui/components/m3e/typography";

import { orderTaxLabel } from "@/lib/order-pricing";

import type { AdminBillingSettings } from "@/data/static/admin-records";

import { CustomerMoney } from "./customer-money";

export function CustomerPriceBreakdown({
  prices,
  billing,
  totalLabel = "Total",
}: {
  prices: { subtotal: number; taxes: number; serviceFee: number; roundOff?: number; total: number };
  billing?: AdminBillingSettings;
  totalLabel?: string;
}) {
  const lines: [string, number][] = [
    ["Subtotal", prices.subtotal],
    [billing?.chargeLabel ?? "Dine-in service fee", prices.serviceFee],
    [orderTaxLabel(billing), prices.taxes],
    ...(prices.roundOff ? [["Round off", prices.roundOff] satisfies [string, number]] : []),
  ];
  return (
    <dl className="grid gap-2.5">
      {lines.map(([label, amount]) => (
        <div
          key={label}
          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
        >
          <Typography as="dt" variant="B2" tone="muted" className="wrap-anywhere">
            {label}
          </Typography>
          <Typography as="dd" variant="S3">
            <CustomerMoney value={amount} />
          </Typography>
        </div>
      ))}
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-outline-variant pt-3">
        <Typography as="dt" variant="S2">
          {totalLabel}
        </Typography>
        <Typography as="dd" variant="Total">
          <CustomerMoney value={prices.total} />
        </Typography>
      </div>
    </dl>
  );
}
