"use client";

import { type ReactNode, useEffect, useState } from "react";

import { IconBellRinging, IconChecks, IconClockHour3 } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { StaffHeader } from "@workspace/ui/components/staff-header";

import { FloorActivityBadge } from "./floor-staff-activity";

type FloorStaffHeaderProps = {
  title: string;
  description?: string;
  readyCount: number;
  requestCount: number;
  navigationTrigger?: ReactNode;
};

function FloorClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // Start after hydration so server and client markup agree in every timezone.
    const initialUpdate = window.setTimeout(() => setNow(new Date()), 0);
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex min-h-(--height-sm) items-center gap-2 text-body font-semibold tabular-nums">
      <IconClockHour3 aria-hidden="true" className="size-4 text-muted-foreground" />
      {now ? (
        <time
          dateTime={now.toISOString()}
          aria-label={`Local time: ${now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`}
        >
          {now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
        </time>
      ) : (
        <span aria-label="Loading local time" className="inline-block w-18 text-muted-foreground">
          —:—
        </span>
      )}
    </div>
  );
}

export function FloorStaffHeader({
  title,
  description,
  readyCount,
  requestCount,
  navigationTrigger,
}: FloorStaffHeaderProps) {
  return (
    <StaffHeader
      title={title}
      description={description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <div role="status" aria-atomic="true" className="flex flex-wrap gap-2 sm:gap-3">
            <Badge
              variant={readyCount > 0 ? "success" : "neutral"}
              className="min-h-(--height-sm) gap-2 px-4 text-sm"
            >
              <IconChecks aria-hidden="true" className="size-4" />
              <FloorActivityBadge group="delivery:Ready" interactive />
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <SlidingNumber value={readyCount} /> ready
              </span>
              <span className="sr-only">
                {readyCount} {readyCount === 1 ? "order" : "orders"} ready to serve
              </span>
            </Badge>
            <Badge
              variant={requestCount > 0 ? "warning" : "neutral"}
              className="min-h-(--height-sm) gap-2 px-4 text-sm"
            >
              <IconBellRinging aria-hidden="true" className="size-4" />
              <FloorActivityBadge group="requests:open" interactive />
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <SlidingNumber value={requestCount} /> {requestCount === 1 ? "request" : "requests"}
              </span>
              <span className="sr-only">
                {requestCount} open service {requestCount === 1 ? "request" : "requests"}
              </span>
            </Badge>
          </div>
          <div className="ml-1 sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <FloorClock />
          </div>
        </>
      }
    />
  );
}
