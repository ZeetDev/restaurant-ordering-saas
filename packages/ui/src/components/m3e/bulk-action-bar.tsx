"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { FloatingToolbar } from "@workspace/ui/components/m3e/toolbar";
import { Typography } from "@workspace/ui/components/m3e/typography";
import type { ReactNode } from "react";
import useMeasure from "react-use-measure";

type BulkActionBarProps = {
  label?: string;
  selectedCount: number;
  onClearSelection: () => void;
  children: ReactNode;
};

/** Render after the records so the measured spacer keeps the final row reachable. */
export function BulkActionBar({
  label = "Bulk actions",
  selectedCount,
  onClearSelection,
  children,
}: BulkActionBarProps) {
  const [measure, { height }] = useMeasure();

  return (
    <>
      <Typography className="sr-only" role="status">
        {selectedCount > 0 ? `${selectedCount} selected` : "No items selected"}
      </Typography>
      {selectedCount > 0 && (
        <>
          <div aria-hidden="true" className="col-span-full" style={{ height }} />
          <div
            ref={measure}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <FloatingToolbar
              variant="vibrant"
              aria-label={label}
              className="pointer-events-auto h-auto w-full flex-wrap justify-between rounded-2xl motion-safe:transition-[opacity,translate] motion-safe:motion-spatial-fast sm:w-fit sm:rounded-full starting:motion-safe:translate-y-2 starting:motion-safe:opacity-0"
            >
              <div className="flex w-full items-center justify-between gap-1 pl-2 sm:w-auto sm:flex-row-reverse sm:pr-2 sm:pl-0">
                <Typography as="span" variant="S3" aria-hidden="true">
                  <SlidingNumber value={selectedCount} /> selected
                </Typography>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Clear selection"
                  onClick={() => {
                    hapticFeedback("selection");
                    onClearSelection();
                  }}
                >
                  <Icon name="close" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1">{children}</div>
            </FloatingToolbar>
          </div>
        </>
      )}
    </>
  );
}
