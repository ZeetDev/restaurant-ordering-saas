"use client";

import { type ReactNode, useEffect, useState } from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { StaffHeader } from "@/components/layout/staff-header";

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
    <div className="flex min-h-10 items-center gap-2 text-body-medium font-semibold tabular-nums">
      <Icon name="schedule" aria-hidden="true" className="size-4 text-muted-foreground" />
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
              variant={((value: string) =>
                value === "success" ||
                value === "info" ||
                value === "vegetarian" ||
                value === "mild"
                  ? "secondary"
                  : value === "warning" || value === "medium"
                    ? "tertiary"
                    : value === "hot" || value === "nonVegetarian"
                      ? "destructive"
                      : value === "neutral"
                        ? "outline"
                        : "default")(readyCount > 0 ? "success" : "neutral")}
            >
              <Icon name="done_all" aria-hidden="true" className="size-4" />
              <FloorActivityBadge group="delivery:Ready" interactive></FloorActivityBadge>
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <SlidingNumber value={readyCount} /> ready
              </span>
              <span className="sr-only">
                {readyCount} {readyCount === 1 ? "order" : "orders"} ready to serve
              </span>
            </Badge>
            <Badge
              variant={((value: string) =>
                value === "success" ||
                value === "info" ||
                value === "vegetarian" ||
                value === "mild"
                  ? "secondary"
                  : value === "warning" || value === "medium"
                    ? "tertiary"
                    : value === "hot" || value === "nonVegetarian"
                      ? "destructive"
                      : value === "neutral"
                        ? "outline"
                        : "default")(requestCount > 0 ? "warning" : "neutral")}
            >
              <Icon name="notifications_active" aria-hidden="true" className="size-4" />
              <FloorActivityBadge group="requests:open" interactive></FloorActivityBadge>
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
    ></StaffHeader>
  );
}
