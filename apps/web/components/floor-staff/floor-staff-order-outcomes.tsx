"use client";

import {
  IconArrowLeft,
  IconCircleOff,
  IconClockHour3,
  IconInfoCircle,
  IconX,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { floorOrderOutcomePreviews } from "@/data/static/floor-staff-order-outcomes";

import { FloorMoney, FloorOrderItems } from "./floor-staff-service-shared";

export function FloorStaffOrderOutcomes({ returnTable }: { returnTable?: number }) {
  return (
    <section className="space-y-6 p-5 sm:p-6 lg:p-8" aria-labelledby="order-outcomes-title">
      <Button
        render={<Link href={returnTable ? `/floor-staff/tables/${returnTable}` : "/floor-staff"} />}
        nativeButton={false}
        role="link"
        variant="ghost"
      >
        <IconArrowLeft aria-hidden="true" />
        {returnTable ? `Back to Table ${returnTable}` : "Floor service"}
      </Button>
      <div>
        <h2 id="order-outcomes-title" className="text-title font-bold">
          Order outcome previews
        </h2>
        <p className="mt-2 max-w-2xl text-sm/6 text-muted-foreground">
          Read-only design examples for a table visit. These sample orders do not change your active
          visits, counts, or bill totals.
        </p>
      </div>
      <Notice tone="info" icon={<IconInfoCircle aria-hidden="true" className="size-4" />}>
        Kitchen and managers own acceptance and cancellation. Floor staff see the result and help
        the guest. These previews send no real operations.
      </Notice>
      <ul className="grid items-start gap-6 xl:grid-cols-3">
        {floorOrderOutcomePreviews.map((order) => {
          const Icon =
            order.tone === "warning"
              ? IconClockHour3
              : order.tone === "error"
                ? IconX
                : IconCircleOff;
          return (
            <li
              key={order.id}
              className="min-w-0 rounded-card border border-border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold">{order.status}</h3>
                <Badge variant={order.tone === "error" ? "destructive" : order.tone} size="lg">
                  <Icon aria-hidden="true" />
                  {order.status}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Table 7 · Sample order #<PreviewReference id={order.id} />
              </p>
              <FloorOrderItems items={order.items} className="mt-5" />
              <p className="mt-4 text-sm/6 text-muted-foreground">{order.note}</p>
              <p className="mt-4 border-t border-border pt-4 text-sm/6 text-muted-foreground">
                {order.message}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{order.billLabel}</span>
                <span className="font-semibold">
                  <FloorMoney value={0} /> bill contribution
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Original order value: <FloorMoney value={order.amount} />
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
