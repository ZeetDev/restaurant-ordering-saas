"use client";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { customerCartPricing } from "@/data/static/customer-cart";

const currency = new Intl.NumberFormat(customerCartPricing.locale, {
  style: "currency",
  currency: customerCartPricing.currency,
  maximumFractionDigits: 0,
});

export function CustomerMoney({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center tabular-nums ${className}`}>
      <span className="sr-only">{currency.format(value)}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        ₹<SlidingNumber locale={customerCartPricing.locale} useGrouping value={value} />
      </span>
    </span>
  );
}
