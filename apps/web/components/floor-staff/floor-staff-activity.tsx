"use client";

import { useRef } from "react";

import {
  ActivityBadge,
  useActivity,
  useActivityAcknowledgement,
} from "@workspace/ui/behavior/activity";

export function FloorActivityBadge({
  group,
  id,
  count = false,
  compact = false,
  interactive = false,
}: {
  group?: string;
  id?: string;
  count?: boolean;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    id ? event.id === id : group ? event.groups.includes(group) : true,
  );
  const ref = useRef<HTMLSpanElement>(null);
  useActivityAcknowledgement(
    ref,
    matching.map((event) => event.id),
  );
  return matching.length ? (
    <span ref={ref} className="inline-flex shrink-0 items-center">
      <ActivityBadge
        count={matching.length}
        showCount={count}
        compact={compact}
        label="unseen updates"
        onAcknowledge={interactive ? () => markSeen(matching) : undefined}
      ></ActivityBadge>
    </span>
  ) : null;
}
