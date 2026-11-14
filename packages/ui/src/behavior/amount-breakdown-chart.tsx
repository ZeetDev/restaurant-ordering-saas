"use client";

import { type ReactNode } from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/m3e/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/m3e/table";
import { formatMoney } from "@workspace/ui/lib/currency";
import { Bar, BarChart, XAxis, YAxis } from "recharts";

export function AmountBreakdownChart({
  data,
  currency = "INR",
  locale = "en-IN",
  label,
}: {
  data: readonly { label: string; amount: number; icon?: ReactNode }[];
  currency?: string;
  locale?: string;
  label: string;
}) {
  return (
    <figure aria-label={label}>
      <ChartContainer
        config={{ amount: { label: "Amount", color: "var(--md-sys-color-primary)" } }}
      >
        <BarChart data={[...data]}>
          <XAxis dataKey="label" />
          <YAxis />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="amount" fill="var(--color-amount)" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Payment method</TableHead>
            <TableHead>Collected</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.label}>
              <TableCell>
                {row.icon}
                {row.label}
              </TableCell>
              <TableCell>
                <span className="sr-only">{formatMoney(row.amount, { currency, locale })}</span>
                <span aria-hidden="true">
                  {
                    new Intl.NumberFormat(locale, { style: "currency", currency })
                      .formatToParts(0)
                      .find((part) => part.type === "currency")?.value
                  }
                  <SlidingNumber value={row.amount} locale={locale} useGrouping decimalPlaces={2} />
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </figure>
  );
}
