import assert from "node:assert/strict";
import test from "node:test";

import { parseCashAmount, roundMoney } from "@workspace/ui/lib/currency";

import { cashierBillRequests, cashierMoney } from "../data/static/cashier-dashboard.ts";

import {
  cashierBalance,
  closeCashierPreview,
  emptyCashierPaymentDraft,
  settleCashierPreview,
  validateCashierPayment,
} from "./cashier-bills.ts";

const bill = cashierBillRequests[0];
const verified = {
  ...emptyCashierPaymentDraft,
  cashReceived: "1500",
  amountVerified: true,
  receiptVerified: true,
};

test("payment requires both checks and sufficient counted cash", () => {
  for (const patch of [
    { amountVerified: false },
    { receiptVerified: false },
    { cashReceived: "" },
    { cashReceived: "1239" },
    { cashReceived: "NaN" },
    { cashReceived: "1240.501" },
  ]) {
    assert.ok(validateCashierPayment(bill, { ...verified, ...patch }));
  }
  assert.equal(validateCashierPayment(bill, verified), null);
  assert.equal(validateCashierPayment(bill, { ...verified, method: "UPI", reference: " " }), null);
  assert.equal(
    validateCashierPayment(bill, { ...verified, method: "UPI", reference: "DEMO-UPI-123" }),
    null,
  );
});

test("cashier confirmations retain paise and rounded change matches the recorded amount", () => {
  const fractional = {
    ...bill,
    items: [{ name: "Soda", quantity: 1, amount: 130 }],
    charges: 36.5,
  };
  const paid = settleCashierPreview(
    fractional,
    { status: "unpaid" },
    { ...verified, cashReceived: "166.50" },
    "recorded",
    166.5,
  );
  assert.equal(paid.ok, true);
  assert.equal(paid.settlement.payment.amount, 166.5);
  assert.equal(cashierMoney(paid.settlement.payment.amount), "₹166.50");
  assert.equal(cashierMoney(roundMoney(167 - paid.settlement.payment.amount)), "₹0.50");
  assert.equal(cashierMoney(roundMoney(500 - 389.1)), "₹110.90");
  assert.equal(
    validateCashierPayment(fractional, { ...verified, cashReceived: "166.49" }),
    "Enter cash received with up to two decimal places that covers the balance due.",
  );
});

test("cash inputs reject extra precision and malformed money without silently rounding", () => {
  for (const value of ["", " ", "NaN", "Infinity", "1e3", "-1", "166.501", "1,500", "1.2.3"])
    assert.equal(parseCashAmount(value), null, value);
  for (const [input, expected] of [
    ["166.50", 166.5],
    ["167", 167],
    [" 166.5 ", 166.5],
    [".50", 0.5],
  ])
    assert.equal(parseCashAmount(input), expected);
});

test("recorded payment cannot be duplicated and closing is a separate protected step", () => {
  const result = settleCashierPreview(bill, { status: "unpaid" }, verified, "recorded", 1240);
  assert.equal(result.ok, true);
  assert.equal(result.settlement.status, "paid");
  assert.equal(result.settlement.payment.amount, 1240);
  assert.equal(settleCashierPreview(bill, result.settlement, verified, "recorded", 1240).ok, false);
  assert.equal(closeCashierPreview({ status: "unpaid" }).status, "unpaid");
  assert.equal(closeCashierPreview({ status: "pending" }).status, "pending");
  const closed = closeCashierPreview(result.settlement);
  assert.equal(closed.status, "closed");
  assert.strictEqual(closeCashierPreview(closed), closed);
  assert.equal(settleCashierPreview(bill, closed, verified, "recorded", 1240).ok, false);
});

test("Other payment notes are optional and supplied references are trimmed", () => {
  for (const reference of ["", "   ", "\n\t"]) {
    const draft = { ...verified, method: "Other", reference };
    assert.equal(validateCashierPayment(bill, draft), null);
    assert.equal(
      settleCashierPreview(bill, { status: "unpaid" }, draft, "recorded", 1240).ok,
      true,
    );
    assert.ok(validateCashierPayment(bill, { ...draft, receiptVerified: false }));
  }
  const result = settleCashierPreview(
    bill,
    { status: "unpaid" },
    { ...verified, method: "Other", reference: "  Card terminal: DEMO-123  " },
    "recorded",
    1240,
  );
  assert.equal(result.ok, true);
  assert.equal(result.settlement.payment.reference, "Card terminal: DEMO-123");
});

test("uncertain outcomes prevent retries; failed recording creates no payment", () => {
  const pending = settleCashierPreview(bill, { status: "unpaid" }, verified, "pending", 1240);
  assert.equal(pending.ok, true);
  assert.equal(pending.settlement.status, "pending");
  assert.equal(
    settleCashierPreview(bill, pending.settlement, verified, "recorded", 1240).ok,
    false,
  );
  const failed = settleCashierPreview(bill, { status: "unpaid" }, verified, "failed", 1240);
  assert.equal(failed.ok, false);
  assert.equal(failed.settlement, undefined);
  assert.equal(verified.cashReceived, "1500");
});

test("stale amounts are rejected and previous payments reduce the balance", () => {
  assert.equal(cashierBalance({ ...bill, previousPaid: 340 }), 900);
  assert.equal(
    settleCashierPreview(bill, { status: "unpaid" }, verified, "recorded", 980).ok,
    false,
  );
  assert.equal(
    settleCashierPreview(
      { ...bill, charges: 160 },
      { status: "unpaid" },
      verified,
      "recorded",
      1240,
    ).ok,
    false,
  );
});
