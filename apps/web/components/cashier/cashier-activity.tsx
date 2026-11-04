"use client";

import { ActivityBadge, ActivityProvider, useActivity } from "@workspace/ui/components/activity";
import type { ReactNode } from "react";

import { cashierPreviewActivity } from "@/data/static/cashier-dashboard";

import { useCashierPreview } from "./cashier-preview-provider";

export function CashierActivityProvider({ children }: { children: ReactNode }) {
  const { revisions } = useCashierPreview();
  const events = cashierPreviewActivity.map((event) => {
    const revision = revisions[event.id];
    return revision ? { ...event, revision: `${event.revision}:preview:${revision}` } : event;
  });
  return (
    <ActivityProvider
      scope="preview:spice-garden:demo-amit:cashier:main-outlet:counter-1"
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
    />
  );
}
