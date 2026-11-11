import type { CashierPreviewRecord } from "../data/static/cashier-dashboard.ts";
import type { CashierReceipt } from "../data/static/cashier-history.ts";
// @ts-expect-error Native Node TypeScript tests require the source extension.
import { cashierHistoryFixtures, cashierSnapshotDate } from "../data/static/cashier-history.ts";
import type { FloorOrder } from "../data/static/floor-staff-dashboard";

import type { CashierBillSettlement } from "./cashier-bills.ts";
import type { TokenResult } from "./cashier-counter-tokens.ts";
// @ts-expect-error Native Node TypeScript tests require the source extension.
import { cashierPreparationNotes } from "./cashier-receipts.ts";

export function buildCashierHistory(
  bills: readonly CashierPreviewRecord[],
  tokens: readonly CashierPreviewRecord[],
  settlements: Record<string, CashierBillSettlement>,
  tokenResults: Record<string, TokenResult>,
  orders: readonly FloorOrder[] = [],
): CashierReceipt[] {
  const created: CashierReceipt[] = [];
  for (const row of orders) {
    const order = row.customerOrder;
    if (!order || order.method !== "upi" || order.paymentStatus !== "paid") continue;
    created.push({
      id: `PREVIEW-UPI-${order.id}`,
      date: cashierSnapshotDate,
      time: "12:24",
      table: row.table,
      visit: row.visitId ?? "",
      method: "UPI",
      amount: order.total,
      status: "Completed",
      visitSettled: ["paid", "closed"].includes(settlements[`bill:${row.visitId}`]?.status ?? ""),
      cashier: "Online payment · preview",
      reference: order.paymentReference ?? "",
      note: "Prepaid customer order. This amount is deducted from the table balance.",
      preparationNotes: cashierPreparationNotes([row]),
    });
  }
  for (const record of [...bills, ...tokens]) {
    const settlement = settlements[record.id];
    const token = tokenResults[record.id];
    const payment = settlement?.payment ?? token;
    if (!payment) continue;
    const pending = settlement?.status === "pending" || token?.status === "pending";
    created.push({
      id: settlement?.payment?.id ?? `PREVIEW-PAY-${record.id}`,
      resourceId: record.id,
      date: cashierSnapshotDate,
      time: "12:24",
      table: record.table,
      visit: record.visit,
      method: payment.method,
      amount: payment.amount,
      status: pending ? "Pending" : "Completed",
      visitSettled: ["paid", "closed"].includes(settlements[`bill:${record.visit}`]?.status ?? ""),
      cashier: "Amit Sharma",
      reference: payment.reference,
      preparationNotes:
        record.kind === "token"
          ? cashierPreparationNotes(orders.filter((row) => row.id === token?.orderId))
          : record.preparationNotes,
      note: pending
        ? record.kind === "token"
          ? "Payment outcome uncertain. No kitchen order has been created. Verify the existing payment before retrying."
          : "Payment outcome uncertain. Verify the existing payment before collecting again or closing the visit."
        : record.kind === "token"
          ? "Payment for this counter order only. The visit stays open."
          : settlement?.status === "closed"
            ? "Payment recorded and preview visit closed."
            : "Payment recorded; the visit remains open until separately closed.",
    });
  }
  return [...created.reverse(), ...cashierHistoryFixtures];
}

export function cashierCollectionTotals(receipts: readonly CashierReceipt[]) {
  const gross = receipts
    .filter((row) => row.status === "Completed")
    .reduce((sum, row) => sum + row.amount, 0);
  const refunds = receipts
    .filter((row) => row.status === "Refunded")
    .reduce((sum, row) => sum + row.amount, 0);
  return { gross, refunds, net: gross - refunds };
}

export function cashierReceiptActivityRevision(
  receipt: CashierReceipt,
  revisions: Record<string, number>,
) {
  return `${receipt.status}:${receipt.resourceId ? (revisions[receipt.resourceId] ?? 0) : 0}`;
}

// Quote every cell and neutralize spreadsheet formula prefixes in exported text.
export function cashierHistoryCsv(receipts: readonly CashierReceipt[]) {
  const cell = (value: string | number) =>
    `"${String(value)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""')}"`;
  const rows = receipts.map((row) => [
    row.id,
    row.date,
    row.time,
    row.table,
    row.visit,
    row.method,
    row.amount,
    row.status,
    row.cashier,
    row.reference,
  ]);
  return [
    [
      "Receipt",
      "Date",
      "Time",
      "Table",
      "Visit",
      "Method",
      "Amount INR",
      "Status",
      "Cashier",
      "Reference",
    ],
    ...rows,
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
