"use client";

import { IconArrowRight } from "@tabler/icons-react";
import { useActivity } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { buttonVariants } from "@workspace/ui/components/button";
import type { MouseEventHandler } from "react";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import type { FloorTable } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";
import { FloorCount, formatFloorMoney } from "./floor-staff-service-shared";

type TableCardTone = "neutral" | "success" | "warning" | "info";

type FloorStaffTableCardProps = {
  table: FloorTable;
  orderCount: number;
  total: number;
  status: string;
  tone: TableCardTone;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

export function FloorStaffTableCard({
  table,
  orderCount,
  total,
  status,
  tone,
  href,
  onClick,
}: FloorStaffTableCardProps) {
  const { unseen } = useActivity();
  const hasNew = unseen.some((event) => event.groups.includes(`table:${table.number}`));
  const label = `Open Table ${table.number}, ${status}${hasNew ? ", new activity" : ""}`;
  const className =
    "group flex size-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card text-left font-normal text-card-foreground outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const content = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold tracking-tight">
            Table {table.number}
            <FloorActivityBadge group={`table:${table.number}`} />
          </h3>
          <p className="flex flex-wrap items-center gap-x-1.5 text-xs/5 text-muted-foreground">
            <span>Floor A</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              <span className="sr-only">Visit ID: </span>
              {table.visitId ?? "No active visit"}
            </span>
          </p>
        </div>
        <Badge variant={tone}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {status}
        </Badge>
      </div>
      <dl className="my-4 grid grid-cols-3 divide-x divide-border px-4 text-sm sm:px-5">
        <div>
          <dt className="text-xs/5 text-muted-foreground">
            {table.visitId ? "Guests" : "Capacity"}
          </dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">
            <FloorCount value={table.visitId ? table.guests : table.seats} />
            {!table.visitId && " seats"}
          </dd>
        </div>
        <div className="px-3">
          <dt className="text-xs/5 text-muted-foreground">
            {table.visitId ? "Seated" : "Availability"}
          </dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">
            {table.visitId ? (
              table.minutes === 0 ? (
                "Just seated"
              ) : (
                <>
                  <FloorCount value={table.minutes} /> min
                </>
              )
            ) : (
              "Ready"
            )}
          </dd>
        </div>
        <div className="pl-3">
          <dt className="text-xs/5 text-muted-foreground">Orders</dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">
            <FloorCount value={orderCount} />
          </dd>
        </div>
      </dl>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
        {table.visitId ? (
          <div className="flex flex-col">
            <span className="text-xs/5 text-muted-foreground">Running bill</span>
            <span className="text-xl font-bold tracking-tight tabular-nums">
              {formatFloorMoney(total)}
            </span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">Ready for guests</span>
        )}
        <span
          className={buttonVariants({
            variant: "link",
            size: "sm",
            className: "px-0 group-hover:underline",
          })}
        >
          {table.visitId ? "View visit" : "Start a visit"}
          <IconArrowRight aria-hidden="true" className="size-4" />
        </span>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label={label}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={onClick} aria-label={label}>
      {content}
    </button>
  );
}
