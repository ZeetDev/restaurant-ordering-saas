// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewReference } from "./preview-reference.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

export type BillHandoffIssue = { message: string; href: string; action: string };

/** Shared preview validation for Floor review and the guarded handoff command. */
export function billHandoffIssue(
  state: RestaurantPreviewState,
  visitId: string,
): BillHandoffIssue | null {
  const table = state.tables.find((entry) => entry.visitId === visitId);
  if (!table)
    return {
      message: "This visit has ended. Review the current table visit.",
      href: "/floor-staff",
      action: "Review tables",
    };
  if (table.bill === "settling") return null;
  const cashierVisit = `/cashier/unpaid-visits?visit=${encodeURIComponent(`bill:${visitId}`)}`;
  if (Object.values(state.pendingCheckouts).includes(visitId))
    return {
      message:
        "A guest checkout is unfinished. Ask Cashier to review its payment before handing off this bill.",
      href: cashierVisit,
      action: "Review unfinished checkout in Cashier",
    };
  const orders = state.orders.filter((order) => order.visitId === visitId);
  const unserved = orders.filter((order) => !["Served", "Rejected"].includes(order.status));
  if (unserved.length)
    return {
      message: `Serve ${unserved.length} outstanding ${unserved.length === 1 ? "order" : "orders"} before handing off this bill.`,
      href: `/floor-staff/tables/${table.number}`,
      action: "Review table orders",
    };
  const token = state.tokens.find(
    (entry) =>
      entry.visit === visitId &&
      !state.cashier.tokenCancellations[entry.id] &&
      state.cashier.tokenResults[entry.id]?.status !== "sent",
  );
  if (token)
    return {
      message: `Counter token ${previewReference(token.id)} still needs Cashier review. Resolve its payment or cancel the unpaid request before handing off this bill.`,
      href: `/cashier/counter-tokens?token=${encodeURIComponent(token.id)}`,
      action: `Review token ${previewReference(token.id)} in Cashier`,
    };
  if (!orders.length)
    return {
      message:
        "This visit has no food orders. Cashier can review and close an unused visit without recording a payment.",
      href: cashierVisit,
      action: "Review unused visit in Cashier",
    };
  return null;
}
