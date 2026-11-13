import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { AdminStaffMember } from "../data/static/admin-staff";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { buildCashierHistory, cashierReceiptActivityRevision } from "./cashier-history.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { floorStaffActivity } from "./floor-staff-activity.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { kitchenMenuActivity } from "./kitchen-menu.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewCounterTokens } from "./restaurant-kitchen.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewBill, previewBills } from "./restaurant-preview-model.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { serviceAccess } from "./service-workspace.ts";

/** Shared resources, isolated combined-view audience; time never renews an event. */
export function serviceActivity(
  state: RestaurantPreviewState,
  member: AdminStaffMember,
): ActivityEvent[] {
  const access = serviceAccess(member);
  if (!access.canUseService) return [];
  const active = (visitId: string | undefined) =>
    state.tables.some((table) => table.visitId && table.visitId === visitId);
  const floor = floorStaffActivity(
    state.tables,
    state.orders.filter((row) => active(row.visitId)),
    state.requests.filter((row) => active(row.visitId)),
  );
  const events = floor.filter(
    (event) => event.id.startsWith("order:") || (access.floor && !event.id.startsWith("history:")),
  );
  if (access.kitchen) events.push(...kitchenMenuActivity(state.menu.items));
  if (access.cashier) {
    const bills = previewBills(state);
    const visits = state.tables
      .filter((table) => table.visitId && table.bill !== "settling")
      .map((table) => previewBill(state, table));
    const tokens = previewCounterTokens(state);
    events.push(
      ...[...bills, ...visits, ...tokens].map((row) => ({
        id: row.id,
        revision: `${row.revision}:${state.cashier.revisions[row.id] ?? 0}`,
        groups: [
          row.kind === "token"
            ? "counter-tokens"
            : bills.some((bill) => bill.id === row.id)
              ? "bill-requests"
              : "unpaid-visits",
        ],
      })),
    );
    events.push(
      ...buildCashierHistory(
        bills,
        tokens,
        state.cashier.settlements,
        state.cashier.tokenResults,
        state.orders,
      ).map((row) => ({
        id: `receipt:${row.id}`,
        revision: cashierReceiptActivityRevision(row, state.cashier.revisions),
        groups: ["payment-history"],
      })),
    );
  }
  return events;
}
