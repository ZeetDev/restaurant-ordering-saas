"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { TableHead } from "@workspace/ui/components/m3e/table";

export type ColumnSortDirection = "ascending" | "descending";

type SortableColumnHeaderProps = {
  label: string;
  direction?: ColumnSortDirection;
  initialDirection?: ColumnSortDirection;
  onSort: (direction: ColumnSortDirection) => void;
  align?: "start" | "end";
  disabled?: boolean;
};

export function SortableColumnHeader({
  label,
  direction,
  initialDirection = "ascending",
  onSort,
  align = "start",
  disabled,
}: SortableColumnHeaderProps) {
  const next =
    direction === "ascending" ? "descending" : direction ? "ascending" : initialDirection;

  return (
    <TableHead
      scope="col"
      aria-sort={direction}
      className={align === "end" ? "px-1 text-end" : "px-1"}
    >
      <Button
        variant={direction ? "text" : "ghost"}
        size="sm"
        disabled={disabled}
        aria-label={`Sort by ${label}, ${next}`}
        onClick={() => {
          hapticFeedback("selection");
          onSort(next);
        }}
      >
        {label}
        {direction === "ascending" ? (
          <Icon name="arrow_upward" />
        ) : direction === "descending" ? (
          <Icon name="arrow_downward" />
        ) : (
          <Icon name="sort" />
        )}
      </Button>
    </TableHead>
  );
}
