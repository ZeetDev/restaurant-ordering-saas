import assert from "node:assert/strict";
import test from "node:test";
import { newTokenDraft, completeToken, tokenBill } from "./cashier-counter-tokens.ts";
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
test("uncertain outcomes block retry and failures create neither payment nor order", () => {
  const draft = verified();
  const pending = completeToken(token, draft, undefined, "pending");
  assert.equal(pending.result.status, "pending");
  assert.match(completeToken(token, draft, pending.result, "recorded").error, /already/);
  assert.equal(completeToken(token, draft, undefined, "failed").result, undefined);
});
