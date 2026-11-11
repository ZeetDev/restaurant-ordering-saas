import type { AdminNotificationDraft } from "../data/static/admin-configuration";

import type { RestaurantPreviewState } from "./restaurant-preview-model";

export type RestaurantAlertRole = "kitchen" | "floor" | "cashier";

export function restaurantSoundAllowed(
  settings: AdminNotificationDraft,
  events: RestaurantAlert[],
  stationEnabled = true,
) {
  return (
    settings.sound &&
    stationEnabled &&
    Number(settings.volume) > 0 &&
    events.some((event) => settings[event.kind])
  );
}
export type RestaurantAlert = {
  id: string;
  revision: string;
  kind:
    | "newOrders"
    | "kitchenAttention"
    | "readyOrders"
    | "serviceRequests"
    | "billHandoffs"
    | "counterTokens";
  title: string;
  description: string;
  href: string;
};

/** Derive alert candidates from existing preview actions; never fabricate arrivals or unread state. */
export function restaurantRoleAlerts(
  state: RestaurantPreviewState,
  role: RestaurantAlertRole,
  attentionMinutes = 12,
): RestaurantAlert[] {
  const active = new Set(state.tables.flatMap((table) => (table.visitId ? [table.visitId] : [])));
  const orders = state.orders.filter((order) => active.has(order.visitId ?? ""));
  if (role === "kitchen")
    return orders.flatMap((order) => [
      ...(order.status === "Accepted"
        ? [
            {
              id: `accepted:${order.id}`,
              revision: String(order.revision ?? 1),
              kind: "newOrders" as const,
              title: "Accepted kitchen order",
              description: `Table ${order.table} · ${order.items}`,
              href: `/kitchen/orders/${encodeURIComponent(order.id)}`,
            },
          ]
        : []),
      ...(["New", "Accepted", "Preparing", "Ready"].includes(order.status) &&
      (order.minutes ?? 0) > attentionMinutes
        ? [
            {
              id: `attention:${order.id}`,
              revision: String(order.revision ?? 1),
              kind: "kitchenAttention" as const,
              title: "Kitchen order needs attention",
              description: `Table ${order.table} · Order ${order.id}`,
              href: `/kitchen/orders/${encodeURIComponent(order.id)}`,
            },
          ]
        : []),
    ]);
  if (role === "floor")
    return [
      ...orders
        .filter((order) => order.status === "Ready")
        .map((order) => ({
          id: `ready:${order.id}`,
          revision: String(order.revision ?? 1),
          kind: "readyOrders" as const,
          title: "Food ready to serve",
          description: `Table ${order.table} · ${order.items}`,
          href: "/floor-staff/ready-to-serve",
        })),
      ...orders
        .filter(
          (order) =>
            order.status === "Ready" &&
            order.readyMinutes >=
              Number(state.adminSetupDrafts.notifications.value.reminderMinutes),
        )
        .map((order) => ({
          id: `ready-reminder:${order.id}`,
          revision: String(order.revision ?? 1),
          kind: "readyOrders" as const,
          title: "Ready food is still waiting",
          description: `Table ${order.table} · Please review the pickup queue`,
          href: "/floor-staff/ready-to-serve",
        })),
      ...state.requests
        .filter((request) => active.has(request.visitId ?? "") && !request.completed)
        .map((request) => ({
          id: `service:${request.id}`,
          revision: String(request.revision ?? 0),
          kind: "serviceRequests" as const,
          title: "Guest service request",
          description: `Table ${request.table} · ${request.label}`,
          href: "/floor-staff/service-requests",
        })),
    ];
  return [
    ...state.tables
      .filter(
        (table) =>
          table.visitId &&
          table.bill === "settling" &&
          !["paid", "closed"].includes(
            state.cashier.settlements[`bill:${table.visitId}`]?.status ?? "",
          ),
      )
      .map((table) => ({
        id: `bill:${table.visitId}`,
        revision: String(table.billHandedOffAt ?? 0),
        kind: "billHandoffs" as const,
        title: "Bill ready for Cashier",
        description: `Table ${table.number} · Floor Staff handed off the bill`,
        href: `/cashier/bill-requests?bill=${encodeURIComponent(`bill:${table.visitId}`)}`,
      })),
    ...state.tokens
      .filter(
        (token) =>
          active.has(token.visit) &&
          !state.cashier.tokenCancellations[token.id] &&
          !state.cashier.tokenResults[token.id],
      )
      .map((token) => ({
        id: `token:${token.id}`,
        revision: token.revision,
        kind: "counterTokens" as const,
        title: "Counter token waiting",
        description: `Table ${token.table} · Token ${token.id}`,
        href: `/cashier/counter-tokens?token=${encodeURIComponent(token.id)}`,
      })),
  ];
}

export function createRestaurantAlertTracker() {
  let scope = "";
  let snapshot = new Map<string, string>();
  const delivered = new Set<string>();
  return {
    advance(nextScope: string, candidates: RestaurantAlert[], settings: AdminNotificationDraft) {
      const baseline = scope !== nextScope;
      if (baseline) {
        scope = nextScope;
        delivered.clear();
      }
      const result = candidates.filter((event) => {
        const key = `${event.id}:${event.revision}`;
        const changed =
          !baseline && snapshot.get(event.id) !== event.revision && !delivered.has(key);
        delivered.add(key);
        return changed && settings[event.kind];
      });
      snapshot = new Map(candidates.map((event) => [event.id, event.revision]));
      while (delivered.size > 512) delivered.delete(delivered.values().next().value!);
      return result;
    },
  };
}
