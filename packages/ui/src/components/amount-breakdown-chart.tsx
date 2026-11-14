"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/m3e/chart";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { formatMoney, roundMoney } from "@workspace/ui/lib/currency";
import type { ReactNode } from "react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";

/** Each category keeps its label, amount, share, and bar together in one row. */
export function AmountBreakdownChart({
  data,
  currency = "INR",
  locale = "en-IN",
  label,
  variant = "bars",
}: {
  data: readonly { label: string; amount: number; icon?: ReactNode }[];
  currency?: string;
  locale?: string;
  label: string;
  variant?: "bars" | "radial";
}) {
  const total = data.reduce((sum, row) => sum + row.amount, 0);
  const money = (amount: number) => formatMoney(amount, { locale, currency });
  const colors = [
    "var(--primary)",
    "var(--restaurant-color-info)",
    "var(--restaurant-color-secondary)",
  ];

  if (variant === "radial") {
    const radialColors = [
      "var(--restaurant-color-primary)",
      "var(--restaurant-color-info)",
      "var(--restaurant-color-warning)",
    ];
    const currencySymbol =
      new Intl.NumberFormat(locale, { style: "currency", currency })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? currency;
    return (
      <figure aria-label={label} className="space-y-5">
        <div className="relative mx-auto aspect-[1.6] w-full max-w-64">
          <ChartContainer
            config={Object.fromEntries(
              data.map((row, index) => [
                `method${index}`,
                { label: row.label, color: radialColors[index % radialColors.length] },
              ]),
            )}
            className="absolute inset-x-0 top-0 aspect-square w-full"
            initialDimension={{ width: 256, height: 256 }}
            aria-hidden="true"
          >
            <RadialBarChart
              data={[Object.fromEntries(data.map((row, index) => [`method${index}`, row.amount]))]}
              startAngle={180}
              endAngle={0}
              innerRadius="70%"
              outerRadius="95%"
              barSize={24}
            >
              <PolarAngleAxis
                type="number"
                domain={[0, total || 1]}
                tick={false}
                axisLine={false}
              />
              {data.map((row, index) => (
                <RadialBar
                  key={row.label}
                  dataKey={`method${index}`}
                  stackId="payments"
                  fill={`var(--color-method${index})`}
                  cornerRadius={5}
                  isAnimationActive={false}
                  className="stroke-card stroke-2"
                />
              ))}
              <ChartTooltip
                cursor={false}
                shared
                wrapperStyle={{ zIndex: 20 }}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, name, item) => {
                      const index = data.findIndex(
                        (_, rowIndex) => item.dataKey === `method${rowIndex}`,
                      );
                      return (
                        <>
                          <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-xs"
                            style={{
                              backgroundColor:
                                radialColors[index >= 0 ? index % radialColors.length : 0],
                            }}
                          />
                          <span className="flex-1 text-muted-foreground">
                            {data[index]?.label ?? name}
                          </span>
                          <span className="font-semibold tabular-nums">{money(Number(value))}</span>
                        </>
                      );
                    }}
                  />
                }
              />
            </RadialBarChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-x-0 bottom-[18%] flex flex-col items-center justify-center gap-1">
            <span className="text-xl font-bold tracking-tight tabular-nums">
              <span aria-hidden="true">
                {currencySymbol}
                <SlidingNumber
                  value={roundMoney(total)}
                  locale={locale}
                  useGrouping
                  decimalPlaces={2}
                />
              </span>
              <span className="sr-only">{money(total)}</span>
            </span>
            <span className="text-xs text-muted-foreground">Total collected</span>
          </div>
        </div>
        <ul className="divide-y divide-border">
          {data.map((row, index) => {
            const share = total > 0 ? Math.round((row.amount / total) * 100) : 0;
            const color = radialColors[index % radialColors.length];
            return (
              <li
                key={row.label}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full"
                    style={{
                      color,
                      backgroundColor: `color-mix(in oklch, ${color} 14%, transparent)`,
                    }}
                  >
                    {row.icon ?? <span className="size-2 rounded-full bg-current" />}
                  </span>
                  <span className="text-sm font-semibold">{row.label}</span>
                </span>
                <span className="flex flex-col items-end gap-1 tabular-nums">
                  <span className="text-sm font-semibold">
                    <span aria-hidden="true">
                      {currencySymbol}
                      <SlidingNumber
                        value={roundMoney(row.amount)}
                        locale={locale}
                        useGrouping
                        decimalPlaces={2}
                      />
                    </span>
                    <span className="sr-only">{money(row.amount)}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span aria-hidden="true">
                      <SlidingNumber value={share} />%
                    </span>
                    <span className="sr-only">{share}% of collected payments</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </figure>
    );
  }

  return (
    <figure aria-label={label}>
      <ul className="space-y-5">
        {data.map((row, index) => {
          const share = total ? (row.amount / total) * 100 : 0;
          return (
            <li key={row.label}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <span className="font-medium">{row.label}</span>
                <span className="inline-flex items-baseline gap-3 tabular-nums">
                  <span className="font-semibold">{money(row.amount)}</span>
                  <span className="min-w-8 text-right text-caption text-muted-foreground">
                    {Math.round(share)}%
                  </span>
                </span>
              </div>
              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${share}%`, backgroundColor: colors[index % colors.length] }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
