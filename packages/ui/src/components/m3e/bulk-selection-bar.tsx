"use client";

import { type ReactNode, useId } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Typography } from "@workspace/ui/components/m3e/typography";

type BulkSelectionBarProps = {
  label: string;
  selectedCount: number;
  totalCount: number;
  onSelectAll: (checked: boolean) => void;
  showCount?: boolean;
  disabled?: boolean;
  children?: ReactNode;
};

export function BulkSelectionBar({
  label,
  selectedCount,
  totalCount,
  onSelectAll,
  showCount = true,
  disabled,
  children,
}: BulkSelectionBarProps) {
  const checkboxId = useId();
  const allSelected = totalCount > 0 && selectedCount === totalCount;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={checkboxId} className="flex min-h-control-standard items-center gap-3 px-3">
        <Checkbox
          id={checkboxId}
          checked={allSelected}
          indeterminate={selectedCount > 0 && !allSelected}
          disabled={disabled || totalCount === 0}
          onCheckedChange={(checked) => {
            hapticFeedback("selection");
            onSelectAll(checked);
          }}
        />
        <Typography as="span" variant="B2">
          {label}
        </Typography>
      </label>
      {(showCount || children) && (
        <div className="flex flex-wrap items-center gap-2">
          {showCount && (
            <Typography variant="B2" tone="muted" role="status">
              <span className="sr-only">{selectedCount} selected</span>
              <span aria-hidden="true">
                <SlidingNumber value={selectedCount} /> selected
              </span>
            </Typography>
          )}
          {children}
        </div>
      )}
    </div>
  );
}
