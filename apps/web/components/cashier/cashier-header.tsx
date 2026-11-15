"use client";

import { type ReactNode } from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { StaffClock } from "@workspace/ui/behavior/staff-clock";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { StaffHeader } from "@/components/layout/staff-header";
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
            <Badge render={<Link href="/cashier/bill-requests" />} variant={"secondary"}>
              <Icon name="receipt_long" aria-hidden="true" className="size-4" />
              <CashierActivityBadge group="bill-requests" />
              <span
                aria-hidden="true"
                className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5"
              >
                <SlidingNumber value={billCount} /> bill requests
              </span>
              <span className="sr-only">{billCount} sample bill requests</span>
            </Badge>
            <Badge render={<Link href="/cashier/counter-tokens" />} variant={"tertiary"}>
              <Icon name="confirmation_number" aria-hidden="true" className="size-4" />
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
          <div className="ml-1 flex min-h-10 items-center gap-2 text-body-medium font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <Icon name="schedule" aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    ></StaffHeader>
  );
}
