import { parseCashAmount } from "@workspace/ui/lib/currency";

import type { CashierPaymentMethod } from "../data/static/cashier-bill-requests.ts";
import type { CashierPreviewRecord } from "../data/static/cashier-dashboard.ts";

/** Sort a snapshot without changing its source order or resource revisions. */
export function sortCashierByWait<T extends Pick<CashierPreviewRecord, "minutes" | "visitMinutes">>(
  records: readonly T[],
  age: "minutes" | "visitMinutes" = "minutes",
) {
  return [...records].sort((a, b) => (b[age] ?? b.minutes) - (a[age] ?? a.minutes));
}

export type CashierPaymentDraft = {
  method: CashierPaymentMethod;
  reference: string;
  cashReceived: string;
  amountVerified: boolean;
  receiptVerified: boolean;
};
export type CashierBillSettlement = {
  status: "unpaid" | "pending" | "paid" | "closed";
  payment?: { id: string; method: CashierPaymentMethod; reference: string; amount: number };
};
export const emptyCashierPaymentDraft: CashierPaymentDraft = {
  method: "Cash",
  reference: "",
  cashReceived: "",
  amountVerified: false,
  receiptVerified: false,
};
export function cashierBalance(bill: CashierPreviewRecord & { previousPaid?: number }) {
  return (
    Math.round(
      (bill.items.reduce((sum, item) => sum + item.amount, bill.charges) -
        (bill.previousPaid ?? 0)) *
        100,
    ) / 100
  );
}
export function validateCashierPayment(bill: CashierPreviewRecord, draft: CashierPaymentDraft) {
  if (!Number.isFinite(cashierBalance(bill)) || cashierBalance(bill) <= 0)
    return "There is no outstanding balance to collect.";
  if (!["Cash", "UPI", "Other"].includes(draft.method)) return "Choose a payment method.";
  if (!draft.amountVerified || !draft.receiptVerified)
    return "Confirm the amount and verify receipt of payment before continuing.";
  if (draft.reference.length > 180) return "Keep the reference or note to 180 characters.";
  if (
    draft.method === "Cash" &&
    (parseCashAmount(draft.cashReceived) === null ||
      Number(draft.cashReceived) < cashierBalance(bill))
  )
    return "Enter cash received with up to two decimal places that covers the balance due.";
  return null;
}

/** Local prototype transition only; never call a provider, payment API, or visit command here. */
export function settleCashierPreview(
  bill: CashierPreviewRecord,
  current: CashierBillSettlement,
  draft: CashierPaymentDraft,
  outcome: "recorded" | "pending" | "failed",
  expectedBalance: number,
): { ok: true; settlement: CashierBillSettlement } | { ok: false; message: string } {
  if (current.status !== "unpaid")
    return {
      ok: false,
      message:
        "This payment already has an outcome. Review its status before taking another payment.",
    };
  if (expectedBalance !== cashierBalance(bill))
    return {
      ok: false,
      message: "The balance changed. Review the bill and verify the new amount.",
    };
  const message = validateCashierPayment(bill, draft);
  if (message) return { ok: false, message };
  if (outcome === "failed")
    return {
      ok: false,
      message:
        "Preview: payment recording failed. Your details are preserved. Verify there is no recorded payment before retrying.",
    };
  return {
    ok: true,
    settlement: {
      status: outcome === "pending" ? "pending" : "paid",
      payment: {
        id: `PREVIEW-${bill.visit}`,
        method: draft.method,
        reference: draft.reference.trim(),
        amount: expectedBalance,
      },
    },
  };
}

export function closeCashierPreview(current: CashierBillSettlement): CashierBillSettlement {
  return current.status === "paid" ? { ...current, status: "closed" } : current;
}
