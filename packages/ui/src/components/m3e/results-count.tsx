"use client";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Typography } from "@workspace/ui/components/m3e/typography";

type ResultsCountProps = {
  total: number;
  singular?: string;
  plural?: string;
  /** Inclusive, one-based positions within the filtered results. */
  range?: { first: number; last: number };
};

export function ResultsCount({
  total,
  singular = "result",
  plural = "results",
  range,
}: ResultsCountProps) {
  const label = total === 1 ? singular : plural;
  const visible = total > 0 && range && (range.first > 1 || range.last < total) ? range : null;
  const positions =
    visible &&
    (visible.first === visible.last ? String(visible.first) : `${visible.first}–${visible.last}`);

  return (
    <Typography variant="B2" tone="muted" role="status">
      <span className="sr-only">
        {visible ? `Showing ${positions} of ` : ""}
        {total} {label}
      </span>
      <span aria-hidden="true">
        {visible && (
          <>
            Showing <SlidingNumber value={visible.first} />
            {visible.first !== visible.last && (
              <>
                –<SlidingNumber value={visible.last} />
              </>
            )}
            {" of "}
          </>
        )}
        <SlidingNumber value={total} /> {label}
      </span>
    </Typography>
  );
}
