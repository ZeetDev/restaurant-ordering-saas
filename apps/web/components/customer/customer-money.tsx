"use client";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { formatMoney, roundMoney } from "@workspace/ui/lib/currency";

import { customerCartPricing } from "@/data/static/customer-cart";

export function CustomerMoney({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`relative inline-flex items-center tabular-nums ${className}`}>
      <span className="sr-only">{formatMoney(value)}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        ₹
        <SlidingNumber
          locale={customerCartPricing.locale}
          useGrouping
          value={roundMoney(value)}
          decimalPlaces={2}
        />
      </span>
    </span>
  );
}
