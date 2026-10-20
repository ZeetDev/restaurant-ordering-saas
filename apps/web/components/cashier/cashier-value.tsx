"use client";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { cashierMoney } from "@/data/static/cashier-dashboard";

export function CashierValue({ value, money = false }: { value: number; money?: boolean }) {
  return (
    <>
      <span aria-hidden="true">
        {money && "₹"}
        <SlidingNumber value={value} locale="en-IN" useGrouping />
      </span>
      <span className="sr-only">{money ? cashierMoney(value) : value}</span>
    </>
  );
}
