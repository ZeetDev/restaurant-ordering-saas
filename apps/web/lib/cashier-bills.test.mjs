import assert from "node:assert/strict";
import test from "node:test";

import { cashierBillRequests } from "../data/static/cashier-dashboard.ts";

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
    { cashReceived: "1240.5" },
  ]) {
    assert.ok(validateCashierPayment(bill, { ...verified, ...patch }));
  }
  assert.equal(validateCashierPayment(bill, verified), null);
  assert.ok(validateCashierPayment(bill, { ...verified, method: "UPI", reference: " " }));
  assert.equal(
    validateCashierPayment(bill, { ...verified, method: "UPI", reference: "DEMO-UPI-123" }),
    null,
  );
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
