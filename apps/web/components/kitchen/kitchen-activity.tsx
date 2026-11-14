"use client";

import { ActivityBadge, useActivity } from "@workspace/ui/behavior/activity";

export function KitchenActivityBadge({
  id,
  ids,
  eventId,
  group = "queue",
  resource = "kitchen",
  compact = false,
  interactive = false,
}: {
  id?: string;
  ids?: readonly string[];
  eventId?: string;
  group?: string;
  resource?: "kitchen" | "menu";
  compact?: boolean;
  interactive?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    eventId
      ? event.id === eventId
      : id
        ? event.id === `${resource}:${id}`
        : ids
          ? ids.some((value) => event.id === `${resource}:${value}`)
          : group === "all" || event.groups.includes(group),
  );
  return (
    <ActivityBadge
      count={matching.length}
      label="unseen kitchen updates"
      compact={compact}
      onAcknowledge={interactive ? () => markSeen(matching) : undefined}
    ></ActivityBadge>
  );
}
