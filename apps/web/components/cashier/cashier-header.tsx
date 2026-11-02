"use client";

import Link from "next/link";

import { IconClockHour3, IconReceipt, IconTicket } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { StaffClock } from "@workspace/ui/components/staff-clock";
import { StaffHeader } from "@workspace/ui/components/staff-header";
import type { ReactNode } from "react";

import { cashierStationPreview } from "@/data/static/cashier";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";

export function CashierHeader({
  title,
  description,
  navigationTrigger,
}: {
  title: string;
  description?: string;
  navigationTrigger: ReactNode;
}) {
  const { billCount } = useCashierPreview();
  return (
    <StaffHeader
      title={title}
      description={description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <Badge
              variant="info"
              className="min-h-(--height-sm) gap-2 px-4 text-sm"
              render={<Link href="/cashier/bill-requests" />}
            >
              <IconReceipt aria-hidden="true" className="size-4" />
              <CashierActivityBadge group="bill-requests" />
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <SlidingNumber value={billCount} /> bill requests
              </span>
              <span className="sr-only">{billCount} sample bill requests</span>
            </Badge>
            <Badge
              variant="warning"
              className="min-h-(--height-sm) gap-2 px-4 text-sm"
              render={<Link href="/cashier/counter-tokens" />}
            >
              <IconTicket aria-hidden="true" className="size-4" />
              <CashierActivityBadge group="counter-tokens" />
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <SlidingNumber value={cashierStationPreview.counterTokens} /> tokens
              </span>
              <span className="sr-only">
                {cashierStationPreview.counterTokens} sample counter tokens
              </span>
            </Badge>
          </div>
          <div className="ml-1 flex min-h-(--height-sm) items-center gap-2 text-body font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <IconClockHour3 aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    />
  );
}
