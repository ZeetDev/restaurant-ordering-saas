import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { FloorOrder, FloorRequest, FloorTable } from "@/data/static/floor-staff-dashboard";
import type { FloorHistoryRecord } from "@/data/static/floor-staff-history";

// Preview records have no server revision. Keep content out of persistence keys.
function revision(values: readonly unknown[]) {
  let hash = 0xcbf29ce484222325n;
  for (const character of JSON.stringify(values)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0)!)) * 0x100000001b3n);
  }
  return hash.toString(16);
}

/** Revisions omit changing clocks/counters so elapsed time never creates new activity. */
export function floorStaffActivity(
  tables: readonly FloorTable[],
  orders: readonly FloorOrder[],
  requests: readonly FloorRequest[],
  history: readonly FloorHistoryRecord[] = [],
): ActivityEvent[] {
  const visit = (number: number) => tables.find((table) => table.number === number)?.visitId;
  return [
    ...history.map((record) => ({
      id: `history:${record.id}`,
      revision: revision([
        record.result,
        record.resultLabel,
        record.title,
        record.description,
        record.context,
        record.details,
        record.amount,
        record.actor,
        record.tableNumber,
        record.visitId,
        record.referenceId,
      ]),
      groups: ["history"],
    })),
    ...orders.map((order) => ({
      id: `order:${order.id}`,
      revision: revision([visit(order.table), order.status, order.items, order.note, order.total]),
      groups: [
        "dashboard",
        `table:${order.table}`,
        `table-orders:${order.table}`,
        "orders",
        `delivery:${order.status}`,
        ...(["Ready", "Picked up", "Served"].includes(order.status) ? ["ready-to-serve"] : []),
      ],
    })),
    ...requests.map((request) => ({
      id: `request:${request.id}`,
      revision: revision([
        visit(request.table),
        request.completed,
        request.label,
        request.message,
        request.revision ?? 0,
      ]),
      groups: [
        "dashboard",
        `table:${request.table}`,
        `table-requests:${request.table}`,
        "service-requests",
        request.completed ? "requests:completed" : "requests:open",
      ],
    })),
    ...tables
      .filter((table) => table.visitId && (table.bill !== "open" || table.billRevision))
      .map((table) => ({
        id: `bill:${table.number}`,
        revision: revision([
          table.visitId,
          table.bill,
          table.billRevision ?? 0,
          orders
            .filter((order) => order.table === table.number)
            .map((order) => [order.id, order.total, order.status])
            .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
        ]),
        groups: [
          "dashboard",
          `table:${table.number}`,
          ...(table.bill === "open" ? [] : ["bill-handoff"]),
          `bills:${table.bill}`,
        ],
      })),
    ...tables
      .filter((table) => table.visitId)
      .map((table) => ({
        id: `visit:${table.number}`,
        revision: revision([table.visitId, table.guests]),
        groups: ["dashboard", `table:${table.number}`],
      })),
    ...tables
      .filter((table) => table.visitId && (table.note.trim() || table.noteRevision))
      .map((table) => ({
        id: `note:${table.number}`,
        revision: revision([table.visitId, table.note, table.noteRevision ?? 0]),
        groups: ["dashboard", `table:${table.number}`],
      })),
  ];
}
