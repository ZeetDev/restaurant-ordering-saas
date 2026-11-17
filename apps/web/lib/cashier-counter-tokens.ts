import type { CashierPreviewRecord } from "../data/static/cashier-dashboard.ts";

import type { CashierPaymentDraft } from "./cashier-bills";
// @ts-expect-error Native Node TypeScript tests require the source extension.
import * as bills from "./cashier-bills.ts";
import type { Checkout } from "./customer-checkout";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { orderPricing } from "./order-pricing.ts";

const { cashierBalance, emptyCashierPaymentDraft, validateCashierPayment } = bills;

export type TokenDraft = { quantities: number[]; note: string; payment: CashierPaymentDraft };
export type TokenResult = {
  status: "pending" | "sent";
  amount: number;
  method: string;
  reference: string;
  orderId: string;
};
export function newTokenDraft(
  token: CashierPreviewRecord & { checkout?: Pick<Checkout, "instructions"> },
  method = emptyCashierPaymentDraft.method,
): TokenDraft {
  return {
    quantities: token.items.map((item) => item.quantity),
    note: token.checkout?.instructions ?? "",
    payment: { ...emptyCashierPaymentDraft, method },
  };
}
export function tokenBill(token: CashierPreviewRecord, draft: TokenDraft): CashierPreviewRecord {
  const bill = {
    ...token,
    items: token.items.flatMap((item, index) => {
      const quantity = draft.quantities[index] ?? 0;
      return quantity > 0
        ? [{ ...item, quantity, amount: (item.amount / item.quantity) * quantity }]
        : [];
    }),
  };
  if (token.pricing === "catalog") {
    const pricing = orderPricing(
      bill.items.reduce((sum, item) => sum + item.amount, 0),
      token.checkout?.billingSettings,
    );
    bill.charges = pricing.serviceFee + pricing.taxes + pricing.roundOff;
  }
  return bill;
}
export function validateToken(
  token: CashierPreviewRecord & { unavailable: string[] },
  draft: TokenDraft,
) {
  if (
    draft.quantities.length !== token.items.length ||
    draft.quantities.some((q) => !Number.isInteger(q) || q < 0 || q > 20)
  )
    return "Use quantities between 0 and 20.";
  if (!draft.quantities.some((q) => q > 0))
    return "Keep at least one available item in this token.";
  if (
    token.items.some(
      (item, i) =>
        (token.unavailableItemIds && item.lineId
          ? token.unavailableItemIds.includes(item.lineId)
          : token.unavailable.includes(item.name)) && (draft.quantities[i] ?? 0) > 0,
    )
  )
    return "Remove unavailable items and confirm the revised total with the guest.";
  if (draft.note.length > 300) return "Keep the kitchen note to 300 characters.";
  return validateCashierPayment(tokenBill(token, draft), draft.payment);
}
export function completeToken(
  token: CashierPreviewRecord & { unavailable: string[] },
  draft: TokenDraft,
  existing: TokenResult | undefined,
  outcome: "recorded" | "pending" | "failed",
) {
  if (existing)
    return { error: "This token already has a payment outcome. Check it before continuing." };
  const error = validateToken(token, draft);
  if (error) return { error };
  if (outcome === "failed")
    return {
      error: "Preview: recording failed. No payment or order was created. Your work is preserved.",
    };
  const bill = tokenBill(token, draft);
  return {
    result: {
      status: outcome === "pending" ? "pending" : "sent",
      amount: cashierBalance(bill),
      method: draft.payment.method,
      reference: draft.payment.reference.trim(),
      orderId: `PREVIEW-${token.id}`,
    } as TokenResult,
  };
}
