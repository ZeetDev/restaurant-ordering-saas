"use client";

/** Each category keeps its label, amount, share, and bar together in one row. */
export function AmountBreakdownChart({
  data,
  currency = "INR",
  locale = "en-IN",
  label,
}: {
  data: readonly { label: string; amount: number }[];
  currency?: string;
  locale?: string;
  label: string;
}) {
  const total = data.reduce((sum, row) => sum + row.amount, 0);
  const money = (amount: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(
      amount,
    );
  const colors = [
    "var(--primary)",
    "var(--restaurant-color-info)",
    "var(--restaurant-color-secondary)",
  ];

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
