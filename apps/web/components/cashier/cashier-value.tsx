"use client";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { roundMoney } from "@workspace/ui/lib/currency";

import { cashierMoney } from "@/data/static/cashier-dashboard";

export function CashierValue({ value, money = false }: { value: number; money?: boolean }) {
  return (
    <span className="relative inline-flex items-baseline tabular-nums">
      <span aria-hidden="true">
        {money && "₹"}
        <SlidingNumber
          value={money ? roundMoney(value) : value}
          locale="en-IN"
          useGrouping
          decimalPlaces={money ? 2 : undefined}
        />
      </span>
      <span className="sr-only">{money ? cashierMoney(value) : value}</span>
    </span>
  );
}
