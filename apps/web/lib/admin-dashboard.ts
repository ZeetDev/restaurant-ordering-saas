// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierSnapshotDate } from "../data/static/cashier-history.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierBalance } from "./cashier-bills.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { buildCashierHistory } from "./cashier-history.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewBill, previewBills } from "./restaurant-preview-model.ts";

export function adminOrderingStatus(state: RestaurantPreviewState) {
  return state.orderingPaused
    ? "Paused"
    : state.adminSetupDrafts.rules.value.customerOrdering
      ? "Open"
      : "Disabled";
}

export function adminDashboardSummary(state: RestaurantPreviewState) {
  const tables = state.tables.filter((table) => table.visitId);
  const visitIds = new Set<string>(
    tables.flatMap((table) => (table.visitId ? [table.visitId] : [])),
  );
  const orders = state.orders.filter((order) => visitIds.has(order.visitId ?? ""));
  const requests = state.requests.filter(
    (request) => visitIds.has(request.visitId ?? "") && !request.completed,
  );
  const bills = tables.map((table) => previewBill(state, table));
  const unpaid = bills.filter(
    (bill) =>
      cashierBalance(bill) > 0 &&
      !["paid", "closed"].includes(state.cashier.settlements[bill.id]?.status ?? ""),
  );
  const receipts = buildCashierHistory(
    previewBills(state),
    state.tokens,
    state.cashier.settlements,
    state.cashier.tokenResults,
    state.orders,
  ).filter((receipt) => receipt.date === cashierSnapshotDate && receipt.status === "Completed");
  const mix = ["Cash", "UPI", "Other"].map((method) => ({
    label: method,
    amount: receipts
      .filter((receipt) => receipt.method === method)
      .reduce((sum, receipt) => sum + receipt.amount, 0),
  }));
  return {
    tables,
    orders,
    requests,
    unpaid,
    billRequests: unpaid.filter((bill) => bill.billRequested),
    waitingOrders: orders.filter((order) => order.status === "New"),
    collected: receipts.reduce((sum, receipt) => sum + receipt.amount, 0),
    paidVisits: new Set(
      receipts.filter((receipt) => receipt.visitSettled === true).map((receipt) => receipt.visit),
    ).size,
    mix,
  };
}
