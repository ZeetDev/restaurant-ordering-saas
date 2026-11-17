import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { buildAdminOrders, buildAdminPayments } from "./admin-records.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

function revision(values: readonly unknown[]) {
  let hash = 0xcbf29ce484222325n;
  for (const character of JSON.stringify(values))
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0)!)) * 0x100000001b3n);
  return hash.toString(16);
}

/** Revisions describe content, never elapsed time, sort order or a render. */
export function adminActivity(state: RestaurantPreviewState): ActivityEvent[] {
  const active = new Set(state.tables.flatMap((table) => (table.visitId ? [table.visitId] : [])));
  return [
    ...Object.values(state.devices).map((device) => ({
      id: `device:${device.id}`,
      revision: String(device.revision),
      groups: ["settings", "setup", "devices"],
    })),
    ...Object.entries(state.qrEvidence).map(([number, evidence]) => ({
      id: `qr:${number}`,
      revision: revision([evidence]),
      groups: ["tables", "setup"],
    })),
    ...Object.entries(state.adminSetupDrafts)
      .filter(([, record]) => record.revision > 0)
      .map(([kind, record]) => ({
        id: `config:${kind}`,
        revision: String(record.revision),
        groups: kind === "categories" ? ["menu", "settings", "setup"] : ["settings", "setup"],
      })),
    ...(state.adminPreviewReview
      ? [
          {
            id: "config:preview-review",
            revision: String(state.adminPreviewReviewRevision),
            groups: ["setup", "settings"],
          },
        ]
      : []),
    ...(state.billingDraft.revision
      ? [
          {
            id: "config:billing",
            revision: String(state.billingDraft.revision),
            groups: ["payments", "settings"],
          },
        ]
      : []),
    ...buildAdminPayments(state).map((receipt) => ({
      id: `receipt:${receipt.id}`,
      revision: revision([
        receipt.status,
        receipt.visitSettled,
        receipt.amount,
        receipt.reference,
        receipt.note,
        receipt.preparationNotes,
        receipt.resourceId ? (state.cashier.revisions[receipt.resourceId] ?? 0) : 0,
      ]),
      groups: ["payments"],
    })),
    ...state.staff.map((member) => ({
      id: `staff:${member.id}`,
      revision: String(member.revision),
      groups: ["staff"],
    })),
    ...Object.values(state.removedTables).map((table) => ({
      id: `table-setup:${table.number}`,
      revision: String(table.setupRevision),
      groups: ["tables"],
    })),
    ...Object.entries(state.optionGroups).map(([id, record]) => ({
      id: `options:${id}`,
      revision: String(record.revision),
      groups: ["menu", "options"],
    })),
    ...state.tables
      .filter((table) => table.setupRevision)
      .map((table) => ({
        id: `table-setup:${table.number}`,
        revision: String(table.setupRevision),
        groups: ["tables"],
      })),
    ...state.menu.items.map((item) => ({
      id: `menu:${item.id}`,
      revision: String(item.revision),
      groups: ["menu", `category:${item.category}`],
    })),
    ...buildAdminOrders(state).map((order) => ({
      id: order.activityId,
      revision: revision([
        order.status,
        order.payment,
        order.summary,
        order.total,
        order.note,
        order.reason,
        order.lines,
        order.details,
      ]),
      groups: active.has(order.visit) && !order.historical ? ["dashboard", "orders"] : ["orders"],
    })),
    ...state.requests
      .filter((request) => active.has(request.visitId ?? ""))
      .map((request) => ({
        id: `request:${request.id}`,
        revision: revision([
          request.revision ?? 0,
          request.completed,
          request.label,
          request.message,
        ]),
        groups: ["dashboard", "service"],
      })),
    ...state.tables
      .filter((table) => table.visitId && table.bill !== "open")
      .map((table) => ({
        id: `bill:${table.visitId}`,
        revision: revision([
          table.bill,
          state.cashier.settlements[`bill:${table.visitId}`]?.status ?? "unpaid",
        ]),
        groups: ["dashboard", "payments"],
      })),
    ...(state.orderingRevision
      ? [
          {
            id: "station:ordering",
            revision: String(state.orderingRevision),
            groups: ["dashboard"],
          },
        ]
      : []),
  ];
}
