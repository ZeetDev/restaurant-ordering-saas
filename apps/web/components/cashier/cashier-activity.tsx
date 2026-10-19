"use client";

import { ActivityBadge, ActivityProvider, useActivity } from "@workspace/ui/components/activity";
import type { ReactNode } from "react";

import { cashierPreviewActivity } from "@/data/static/cashier-dashboard";

export function CashierActivityProvider({ children }: { children: ReactNode }) {
  return (
    <ActivityProvider
      scope="preview:spice-garden:demo-amit:cashier:main-outlet:counter-1"
      events={cashierPreviewActivity}
    >
      {children}
    </ActivityProvider>
  );
}

export function CashierActivityBadge({
  id,
  group,
  compact = false,
  interactive = false,
}: {
  id?: string;
  group?: string;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    id ? event.id === id : group ? event.groups.includes(group) : true,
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
