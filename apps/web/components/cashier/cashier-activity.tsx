"use client";

import { type ReactNode } from "react";

import { ActivityBadge, ActivityProvider, useActivity } from "@workspace/ui/behavior/activity";

import { cashierReceiptActivityRevision } from "@/lib/cashier-history";
import { usePreviewActivityScope, useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { useCashierPreview } from "./cashier-preview-provider";

export function CashierActivityProvider({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  const activityPrefix = usePreviewActivityScope();
  const { epoch } = useRestaurantPreview();
  const { revisions, history, settlements, bills, openVisits, tokens } = useCashierPreview();
  const cashierPreviewActivity = [...bills, ...openVisits, ...tokens].map((record) => ({
    id: record.id,
    revision: record.revision,
    groups: [
      "dashboard",
      record.kind === "token"
        ? "counter-tokens"
        : bills.some((bill) => bill.id === record.id)
          ? "bill-requests"
          : "unpaid-visits",
    ],
  }));
  const events = cashierPreviewActivity.map((event) => {
    const revision = revisions[event.id];
    const isBill = event.groups.includes("bill-requests");
    const groups = event.groups.filter((group) => group !== "unpaid-visits");
    if (isBill && !groups.includes("bill-requests")) groups.push("bill-requests");
    if (
      !event.groups.includes("counter-tokens") &&
      !["paid", "closed"].includes(settlements[event.id]?.status ?? "unpaid")
    )
      groups.push("unpaid-visits");
    return {
      ...event,
      groups,
      revision: revision ? `${event.revision}:preview:${revision}` : event.revision,
    };
  });
  events.push(
    ...history.map((receipt) => ({
      id: `receipt:${receipt.id}`,
      revision: cashierReceiptActivityRevision(receipt, revisions),
      groups: ["payment-history"],
    })),
  );
  return (
    <ActivityProvider
      scope={
        actorId
          ? `${activityPrefix}preview:spice-garden:${actorId}:cashier:main-outlet:counter-1:${epoch}`
          : "preview:spice-garden:demo-amit:cashier:main-outlet:counter-1"
      }
      events={events}
    >
      {children}
    </ActivityProvider>
  );
}

export function CashierActivityBadge({
  id,
  ids,
  group,
  compact = false,
  interactive = false,
}: {
  id?: string;
  ids?: string[];
  group?: string;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    id
      ? event.id === id
      : ids
        ? ids.includes(event.id)
        : group
          ? event.groups.includes(group)
          : true,
  );
  return (
    <ActivityBadge
      count={matching.length}
      label="unseen cashier updates"
      compact={compact}
      onAcknowledge={interactive ? () => markSeen(matching) : undefined}
    ></ActivityBadge>
  );
}
