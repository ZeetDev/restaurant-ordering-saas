"use client";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { currencyDigits, formatBusinessMoney } from "@/lib/business-money";

export function BusinessMoneyValue({ amount, currency }: { amount: number; currency: string }) {
  return (
    <span className="inline-flex items-baseline gap-1 tabular-nums">
      <span aria-hidden="true" className="inline-flex items-baseline gap-1">
        {currency}
        <SlidingNumber
          value={amount}
          decimalPlaces={currencyDigits(currency)}
          locale="en"
          useGrouping
        />
      </span>
      <span className="sr-only">{formatBusinessMoney(amount, currency)}</span>
    </span>
  );
}
