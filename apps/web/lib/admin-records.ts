import type { AdminBillingSettings, AdminRecordFilters } from "../data/static/admin-records";
import type { CashierReceipt } from "../data/static/cashier-history";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierSnapshotDate } from "../data/static/cashier-history.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { buildCashierHistory } from "./cashier-history.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { orderPricing } from "./order-pricing.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewReferenceSearch } from "./preview-reference.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewBills } from "./restaurant-preview-model.ts";

export type AdminOrderRecord = {
  key: string;
  activityId: string;
  id: string;
  visit: string;
  table: number;
  date: string;
  status: string;
  payment: string;
  source: string;
  total: number;
  summary: string;
  note: string;
  reason: string;
  details: readonly string[];
  historical: boolean;
  lines: { name: string; quantity: number; amount: number; instructions?: string }[];
  subtotal?: number;
  serviceFee?: number;
  taxes?: number;
  roundOff?: number;
};

export function buildAdminOrders(state: RestaurantPreviewState): AdminOrderRecord[] {
  const rows: AdminOrderRecord[] = state.orders.map((order) => {
    const saved = order.customerOrder;
    const orderPrepaid = saved?.paymentStatus === "paid";
    const paid =
      orderPrepaid ||
      ["paid", "closed"].includes(state.cashier.settlements[`bill:${order.visitId}`]?.status ?? "");
    const payment =
      saved?.refundStatus === "refunded"
        ? "Refunded"
        : order.status === "Rejected"
          ? orderPrepaid
            ? "Refund review"
            : "Not charged"
          : paid
            ? "Paid"
            : order.status === "New"
              ? "Not charged"
              : "Due at settlement";
    return {
      key: `shared:${order.visitId}:${order.id}`,
      activityId: `order:${order.id}`,
      id: order.id,
      visit: order.visitId ?? "Unrecorded visit",
      table: order.table,
      date: cashierSnapshotDate,
      status: order.status,
      payment,
      source: order.source ?? "Sample order",
      total: order.total,
      summary: order.items,
      note: order.note ?? "",
      reason: order.rejectionReason ?? saved?.rejectionReason ?? "",
      details: saved
        ? ["Saved checkout prices and quantities; current menu changes do not reprice this order."]
        : ["Bundled sample order. Individual unit prices were not recorded for this fixture."],
      historical: false,
      lines: saved
        ? saved.lines.map((line) => ({
            name: line.name,
            quantity: line.quantity,
            amount: line.price * line.quantity,
            instructions: [
              line.selectedOptions?.map((option) => `${option.group}: ${option.name}`).join(" · "),
              line.instructions,
            ]
              .filter(Boolean)
              .join(" · "),
          }))
        : [{ name: order.items, quantity: 1, amount: order.total }],
      ...(saved
        ? {
            subtotal: saved.subtotal,
            serviceFee: saved.serviceFee,
            taxes: saved.taxes,
            roundOff: saved.roundOff ?? 0,
          }
        : {}),
    };
  });
  const seen = new Set(state.orders.map((order) => `${order.visitId}:${order.id}`));
  for (const record of [...state.history].sort((a, b) =>
    b.occurredAt.localeCompare(a.occurredAt),
  )) {
    const identity = `${record.visitId}:${record.referenceId}`;
    if (record.type !== "order" || seen.has(identity)) continue;
    seen.add(identity);
    rows.push({
      key: `history:${record.id}`,
      activityId: `admin-history:${record.id}`,
      id: record.referenceId,
      visit: record.visitId,
      table: record.tableNumber,
      date: record.occurredAt.slice(0, 10),
      status:
        record.result === "served"
          ? "Served"
          : record.result === "canceled"
            ? "Canceled"
            : record.resultLabel,
      payment: "Not recorded",
      source: "Floor history",
      total: record.amount ?? 0,
      summary: record.description,
      note: record.context,
      reason: record.result === "canceled" ? record.details.join(" · ") : "",
      details: [`Recorded by ${record.actor}`, ...record.details],
      historical: true,
      lines: [],
    });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
}

export function buildAdminPayments(state: RestaurantPreviewState): CashierReceipt[] {
  return buildCashierHistory(
    previewBills(state),
    state.tokens,
    state.cashier.settlements,
    state.cashier.tokenResults,
    state.orders,
  ).sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || a.id.localeCompare(b.id),
  );
}
export function invalidRecordRange(filters: Pick<AdminRecordFilters, "from" | "to">) {
  return !!filters.from && !!filters.to && filters.from > filters.to;
}
export function filterAdminOrders(rows: readonly AdminOrderRecord[], filters: AdminRecordFilters) {
  if (invalidRecordRange(filters)) return [];
  const search = filters.query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!filters.from || row.date >= filters.from) &&
      (!filters.to || row.date <= filters.to) &&
      (filters.status === "all" || row.status === filters.status) &&
      (filters.source === "all" || row.source === filters.source) &&
      (filters.payment === "all" || row.payment === filters.payment) &&
      `${previewReferenceSearch(row.id)} table ${row.table} ${row.visit} ${row.summary}`
        .toLowerCase()
        .includes(search),
  );
}
export function filterAdminPayments(rows: readonly CashierReceipt[], filters: AdminRecordFilters) {
  if (invalidRecordRange(filters)) return [];
  const search = filters.query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!filters.from || row.date >= filters.from) &&
      (!filters.to || row.date <= filters.to) &&
      (filters.status === "all" || row.status === filters.status) &&
      (filters.method === "all" || row.method === filters.method) &&
      (filters.actor === "all" || row.cashier === filters.actor) &&
      `${row.id} table ${row.table} ${row.visit} ${row.reference}`.toLowerCase().includes(search),
  );
}
export function adminOrdersCsv(rows: readonly AdminOrderRecord[]) {
  const cell = (value: string | number) =>
    `"${String(value)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""')}"`;
  return [
    [
      "Order",
      "Date",
      "Table",
      "Visit",
      "Status",
      "Payment context",
      "Source",
      "Amount INR",
      "Items",
      "Note",
    ],
    ...rows.map((row) => [
      row.id,
      row.date,
      row.table,
      row.visit,
      row.status,
      row.payment,
      row.source,
      row.total,
      row.summary,
      row.note,
    ]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
export function validateBillingSettings(settings: AdminBillingSettings) {
  const errors: Partial<Record<keyof AdminBillingSettings, string>> = {};
  if (settings.guestMethods?.upi)
    errors.guestMethods =
      "Online UPI requires a verified payment provider. Use counter UPI in this preview.";
  for (const key of ["upiLabel", "chargeLabel"] as const)
    if (!settings[key]?.trim() || settings[key].length > 60)
      errors[key] = "Enter a label of 1–60 characters.";
  if (!["flat", "percent"].includes(settings.chargeMode))
    errors.chargeMode = "Choose a flat or percentage charge.";
  if (typeof settings.roundOff !== "boolean")
    errors.roundOff = "Choose whether to round the total.";
  if (settings.chargeMode === "percent" && Number(settings.serviceFee) > 100)
    errors.serviceFee = "Percentage charge must be 0–100.";
  if (
    !settings.guestMethods ||
    ["later", "counter", "upi"].some(
      (key) =>
        typeof settings.guestMethods[key as keyof typeof settings.guestMethods] !== "boolean",
    ) ||
    !(["later", "counter", "upi"] as const).some((key) => settings.guestMethods[key])
  )
    errors.guestMethods = "Keep at least one guest payment choice.";
  if (
    !settings.cashierMethods ||
    ["Cash", "UPI", "Other"].some(
      (key) =>
        typeof settings.cashierMethods[key as keyof typeof settings.cashierMethods] !== "boolean",
    ) ||
    !(["Cash", "UPI", "Other"] as const).some((key) => settings.cashierMethods[key])
  )
    errors.cashierMethods = "Keep at least one manual payment method.";
  if (!/^\d+$/.test(settings.serviceFee) || Number(settings.serviceFee) > 1000)
    errors.serviceFee = "Enter a whole-rupee service fee from 0–1,000.";
  if (!/^\d+(\.\d{1,2})?$/.test(settings.taxPercent) || Number(settings.taxPercent) > 30)
    errors.taxPercent = "Enter a sample tax percentage from 0–30, with up to two decimal places.";
  if (settings.receiptFooter.length > 120)
    errors.receiptFooter = "Keep the footer to 120 characters.";
  if (typeof settings.showItemNotes !== "boolean")
    errors.showItemNotes = "Choose whether to show item notes.";
  return errors;
}
export function previewBillingTotal(settings: AdminBillingSettings, subtotal: number) {
  if (
    Object.keys(validateBillingSettings(settings)).length ||
    !Number.isInteger(subtotal) ||
    subtotal < 0 ||
    subtotal > 1000000
  )
    return null;
  return orderPricing(subtotal, settings);
}

/** Collections include prepayments; the paid-visit average uses fully settled visits only. */
export function adminPaymentSummary(rows: readonly CashierReceipt[]) {
  const completed = rows.filter((row) => row.status === "Completed");
  const collected = completed.reduce((sum, row) => sum + row.amount, 0);
  const settled = completed.filter((row) => row.visitSettled === true);
  const visits = new Set(settled.map((row) => row.visit));
  const settledAmount = settled.reduce((sum, row) => sum + row.amount, 0);
  const methods = [...new Set(completed.map((row) => row.method))].map((method) => {
    const amount = completed
      .filter((row) => row.method === method)
      .reduce((sum, row) => sum + row.amount, 0);
    return {
      method,
      amount,
      percent: collected ? Math.round((amount / collected) * 1000) / 10 : 0,
    };
  });
  return { visits: visits.size, average: visits.size ? settledAmount / visits.size : 0, methods };
}
