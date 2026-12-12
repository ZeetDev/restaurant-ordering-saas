"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Alert } from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Typography } from "@workspace/ui/components/m3e/typography";

export function RecordListLoading({
  label = "Loading records",
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div className="grid gap-2">
      <Typography variant="B2" tone="muted" role="status">
        {label}
      </Typography>
      <div aria-hidden="true" className="divide-y divide-outline-variant">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-3 py-3">
            <Skeleton className="size-4.5 shrink-0 motion-reduce:animate-none" />
            <div className="grid min-w-0 flex-1 gap-2">
              <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />
              <Skeleton className="h-3 w-1/3 motion-reduce:animate-none" />
            </div>
            <Skeleton className="h-4 w-12 shrink-0 motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function RecordListError({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry: () => void;
}) {
  return (
    <Alert variant="destructive">
      <Icon name="error" fill={false} />
      <Typography as="h3" variant="S2">
        {title}
      </Typography>
      <div className="grid justify-items-start gap-2">
        <Typography variant="B2">{description}</Typography>
        <Button
          variant="outlined"
          onClick={() => {
            hapticFeedback("selection");
            onRetry();
          }}
        >
          <Icon name="refresh" />
          Retry
        </Button>
      </div>
    </Alert>
  );
}
