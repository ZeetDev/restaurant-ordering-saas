import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { KitchenLane, KitchenStatus, KitchenTicket } from "../data/static/kitchen-queue";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { kitchenAttentionMinutes } from "../data/static/kitchen-queue.ts";

export function kitchenLane(ticket: KitchenTicket): KitchenLane | null {
  return ["rejected", "picked-up", "served"].includes(ticket.status)
    ? null
    : ticket.status === "accepted"
      ? "preparing"
      : (ticket.status as KitchenLane);
}

export function kitchenNeedsAttention(ticket: KitchenTicket, threshold = kitchenAttentionMinutes) {
  return kitchenLane(ticket) !== null && ticket.minutes > threshold;
}

/** Preview-only lifecycle. Floor staff own pickup and serving. */
export function transitionKitchenTicket(
  ticket: KitchenTicket,
  next: KitchenStatus,
  reason?: string,
): KitchenTicket {
  const allowed =
    (ticket.status === "new" && (next === "accepted" || next === "rejected")) ||
    (ticket.status === "accepted" && next === "preparing") ||
    (ticket.status === "preparing" && next === "ready");
  if (!allowed || (next === "rejected" && !reason?.trim())) return ticket;
  return {
    ...ticket,
    status: next,
    revision: ticket.revision + 1,
    rejectionReason: next === "rejected" ? reason!.trim() : undefined,
  };
}

export function kitchenQueueActivity(
  tickets: readonly KitchenTicket[],
  threshold = kitchenAttentionMinutes,
): ActivityEvent[] {
  return tickets.map((ticket) => ({
    id: `kitchen:${ticket.id}`,
    revision: String(ticket.revision),
    groups: [
      "queue",
      `lane:${kitchenLane(ticket) ?? "rejected"}`,
      `table:${ticket.table}`,
      ...(kitchenNeedsAttention(ticket, threshold) ? ["attention"] : []),
    ],
  }));
}

export function visibleKitchenTickets(
  tickets: readonly KitchenTicket[],
  filter: string,
  table: string,
  sort: string,
  threshold = kitchenAttentionMinutes,
) {
  return tickets
    .filter(
      (ticket) =>
        kitchenLane(ticket) !== null &&
        (table === "all" || ticket.table === Number(table)) &&
        (filter === "all" ||
          (filter === "attention"
            ? kitchenNeedsAttention(ticket, threshold)
            : kitchenLane(ticket) === filter)),
    )
    .sort((a, b) =>
      sort === "table"
        ? a.table - b.table
        : sort === "newest"
          ? a.minutes - b.minutes
          : b.minutes - a.minutes,
    );
}
