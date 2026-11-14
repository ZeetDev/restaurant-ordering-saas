"use client";

import { ActivityBadge, useActivity } from "@workspace/ui/behavior/activity";

export function AdminActivityBadge({
  group,
  ids,
  interactive = false,
  count = false,
}: {
  group?: string;
  ids?: readonly string[];
  interactive?: boolean;
  count?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    ids ? ids.includes(event.id) : !!group && event.groups.includes(group),
  );
  return (
    <ActivityBadge
      count={matching.length}
      showCount={count}
      label="unseen Admin updates"
      onAcknowledge={interactive ? () => markSeen(matching) : undefined}
    ></ActivityBadge>
  );
}
