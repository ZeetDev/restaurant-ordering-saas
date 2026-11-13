"use client";

import { IconClockHour3, IconReceipt, IconTicket } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { StaffClock } from "@workspace/ui/components/staff-clock";
import { StaffHeader } from "@workspace/ui/components/staff-header";
import type { ReactNode } from "react";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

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
  const { billCount, tokenCount } = useCashierPreview();
  return (
    <StaffHeader
      title={title}
      description={description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <div className="flex max-w-full min-w-0 flex-wrap gap-2 sm:gap-3">
            <Badge
              variant="info"
              className="h-auto min-h-(--height-sm) max-w-full flex-wrap gap-2 px-4 py-2 text-sm whitespace-normal"
              render={<Link href="/cashier/bill-requests" />}
            >
              <IconReceipt aria-hidden="true" className="size-4" />
              <CashierActivityBadge group="bill-requests" />
              <span
                aria-hidden="true"
                className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5"
              >
                <SlidingNumber value={billCount} /> bill requests
              </span>
              <span className="sr-only">{billCount} sample bill requests</span>
            </Badge>
            <Badge
              variant="warning"
              className="h-auto min-h-(--height-sm) max-w-full flex-wrap gap-2 px-4 py-2 text-sm whitespace-normal"
              render={<Link href="/cashier/counter-tokens" />}
            >
              <IconTicket aria-hidden="true" className="size-4" />
              <CashierActivityBadge group="counter-tokens" />
              <span
                aria-hidden="true"
                className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5"
              >
                <SlidingNumber value={tokenCount} /> tokens
              </span>
              <span className="sr-only">{tokenCount} sample counter tokens</span>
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
