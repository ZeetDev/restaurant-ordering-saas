import assert from "node:assert/strict";
import test from "node:test";

import { cashierBalance } from "./cashier-bills.ts";
import { completeToken, newTokenDraft, tokenBill } from "./cashier-counter-tokens.ts";
const token = {
  id: "A106",
  kind: "token",
  revision: "1",
  table: 12,
  visit: "V-test",
  orders: 0,
  minutes: 7,
  note: "",
  charges: 0,
  unavailable: [],
  items: [{ name: "Soup", quantity: 2, amount: 320 }],
};
function verified() {
  const draft = newTokenDraft(token);
  draft.payment = {
    method: "Cash",
    cashReceived: "400",
    reference: "",
    amountVerified: true,
    receiptVerified: true,
  };
  return draft;
}
test("quantity edits reprice from the unit price and removed items leave the bill", () => {
  const draft = verified();
  draft.quantities = [3];
  assert.equal(tokenBill(token, draft).items[0].amount, 480);
  draft.quantities = [0];
  assert.equal(tokenBill(token, draft).items.length, 0);
  assert.match(completeToken(token, draft, undefined, "recorded").error, /at least one/);
});
test("unavailable items and unverified payment block order creation", () => {
  assert.match(
    completeToken({ ...token, unavailable: ["Soup"] }, verified(), undefined, "recorded").error,
    /unavailable/,
  );
  const draft = verified();
  draft.payment.receiptVerified = false;
  assert.match(completeToken(token, draft, undefined, "recorded").error, /verify/);
});
test("paid token creates one order and blocks duplicate submissions", () => {
  const draft = verified();
  const first = completeToken(token, draft, undefined, "recorded");
  assert.equal(first.result.status, "sent");
  assert.equal(first.result.amount, 320);
  assert.equal(first.result.orderId, "PREVIEW-A106");
  assert.match(completeToken(token, draft, first.result, "recorded").error, /already/);
});

test("Other token payment notes are optional while receipt verification remains required", () => {
  const draft = verified();
  draft.payment.method = "Other";
  draft.payment.reference = "  ";
  assert.equal(completeToken(token, draft, undefined, "recorded").result.status, "sent");
  assert.ok(
    completeToken(
      token,
      { ...draft, payment: { ...draft.payment, receiptVerified: false } },
      undefined,
      "recorded",
    ).error,
  );
  draft.payment.reference = "Card terminal DEMO-456";
  assert.equal(completeToken(token, draft, undefined, "recorded").result.status, "sent");
});

test("a remembered payment method starts a fresh unverified token draft", () => {
  const draft = newTokenDraft(token, "UPI");
  assert.equal(draft.payment.method, "UPI");
  assert.equal(draft.payment.reference, "");
  assert.equal(draft.payment.amountVerified, false);
  assert.equal(draft.payment.receiptVerified, false);
  assert.equal(newTokenDraft(token).payment.method, "Cash");
});

test("new token drafts retain guest preparation notes", () => {
  assert.equal(
    newTokenDraft({ ...token, checkout: { instructions: "No onion" } }).note,
    "No onion",
  );
  assert.equal(
    newTokenDraft({ ...token, note: "Verify payment before creating an order." }).note,
    "",
  );
});

test("catalog token charges and payment reprice together after quantity edits", () => {
  const catalog = {
    ...token,
    pricing: "catalog",
    charges: 46,
    items: [{ name: "Paneer tikka", quantity: 1, amount: 320 }],
  };
  const draft = newTokenDraft(catalog);
  draft.quantities = [2];
  draft.payment = { ...verified().payment, cashReceived: "800" };
  const bill = tokenBill(catalog, draft);
  assert.equal(bill.charges, 62);
  const total = bill.items.reduce((sum, item) => sum + item.amount, bill.charges);
  assert.equal(total, 702);
  assert.equal(completeToken(catalog, draft, undefined, "recorded").result.amount, total);
  draft.quantities = [1];
  assert.equal(tokenBill(catalog, draft).charges, 46);
});

test("recorded and uncertain counter amounts retain the reviewed currency precision", () => {
  const catalog = {
    ...token,
    pricing: "catalog",
    items: [{ name: "Fresh lime soda", quantity: 1, amount: 101 }],
    checkout: {
      billingSettings: {
        serviceFee: "3",
        chargeMode: "percent",
        taxPercent: "18",
        roundOff: false,
      },
    },
  };
  const draft = newTokenDraft(catalog);
  draft.payment = { ...verified().payment, cashReceived: "200" };
  const reviewed = cashierBalance(tokenBill(catalog, draft));
  assert.equal(reviewed, 122.21);
  for (const outcome of ["recorded", "pending"]) {
    const completed = completeToken(catalog, draft, undefined, outcome);
    assert.equal(completed.result.amount, reviewed);
    assert.equal(completed.result.status, outcome === "pending" ? "pending" : "sent");
  }
});

test("uncertain outcomes block retry and failures create neither payment nor order", () => {
  const draft = verified();
  const pending = completeToken(token, draft, undefined, "pending");
  assert.equal(pending.result.status, "pending");
  assert.match(completeToken(token, draft, pending.result, "recorded").error, /already/);
  assert.equal(completeToken(token, draft, undefined, "failed").result, undefined);
});
