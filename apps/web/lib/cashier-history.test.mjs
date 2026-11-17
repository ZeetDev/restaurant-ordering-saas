import assert from "node:assert/strict";
import test from "node:test";

import { cashierBillRequests, cashierCounterTokens } from "../data/static/cashier-dashboard.ts";
import { cashierSnapshotDate } from "../data/static/cashier-history.ts";

import {
  buildCashierHistory,
  cashierCollectionTotals,
  cashierHistoryCsv,
} from "./cashier-history.ts";
import { cashierReceiptPreparationLines } from "./cashier-receipts.ts";

test("history and dashboard share today's completed receipts; refund dates and failed attempts stay separate", () => {
  const rows = buildCashierHistory(cashierBillRequests, cashierCounterTokens, {}, {});
  assert.deepEqual(
    cashierCollectionTotals(rows.filter((row) => row.date === cashierSnapshotDate)),
    { gross: 16970, refunds: 0, net: 16970 },
  );
  assert.deepEqual(cashierCollectionTotals(rows), { gross: 16970, refunds: 300, net: 16670 });
  assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
});

test("pending payments are excluded; resolving or closing keeps one receipt without charging twice", () => {
  const bill = cashierBillRequests[0];
  const payment = { id: `PREVIEW-${bill.visit}`, method: "Cash", reference: "", amount: 1240 };
  const pending = buildCashierHistory(
    [bill],
    [],
    { [bill.id]: { status: "pending", payment } },
    {},
  );
  assert.equal(pending[0].status, "Pending");
  assert.match(pending[0].note, /outcome uncertain/);
  assert.doesNotMatch(pending[0].note, /Payment recorded/);
  assert.equal(cashierCollectionTotals(pending).gross, 16970);
  for (const status of ["paid", "closed"]) {
    const rows = buildCashierHistory([bill], [], { [bill.id]: { status, payment } }, {});
    assert.equal(rows.filter((row) => row.id === payment.id).length, 1);
    assert.match(rows[0].note, /Payment recorded/);
    assert.equal(cashierCollectionTotals(rows).gross, 18210);
  }
});

test("counter order receipt uses its final edited payment amount and excludes uncertain results", () => {
  const token = cashierCounterTokens[0];
  const result = {
    status: "pending",
    amount: 180,
    method: "UPI",
    reference: "DEMO-UPI",
    orderId: "PREVIEW-A106",
  };
  assert.equal(
    cashierCollectionTotals(buildCashierHistory([], [token], {}, { [token.id]: result })).gross,
    16970,
  );
  assert.match(
    buildCashierHistory([], [token], {}, { [token.id]: result })[0].note,
    /No kitchen order has been created/,
  );
  const rows = buildCashierHistory([], [token], {}, { [token.id]: { ...result, status: "sent" } });
  assert.equal(cashierCollectionTotals(rows).gross, 17150);
  assert.equal(rows[0].resourceId, token.id);
  assert.equal(rows[0].amount, 180);
});

test("CSV includes the filtered dataset and safely escapes commas, quotes and formula prefixes", () => {
  const row = buildCashierHistory([], [], {}, {})[0];
  const csv = cashierHistoryCsv([{ ...row, reference: '=HYPERLINK("example", "x")' }]);
  assert.equal(csv.split("\r\n").length, 2);
  assert.ok(csv.includes('"\'=HYPERLINK(""example"", ""x"")"'));
  assert.ok(csv.includes('"16970"') === false);
});

test("a retried uncertain payment is new activity while rerenders keep the same revision", async () => {
  const { cashierReceiptActivityRevision } = await import("./cashier-history.ts");
  const receipt = {
    ...buildCashierHistory([], [], {}, {})[0],
    resourceId: "A106",
    status: "Pending",
  };
  const first = cashierReceiptActivityRevision(receipt, { A106: 1 });
  assert.equal(cashierReceiptActivityRevision({ ...receipt }, { A106: 1 }), first);
  assert.notEqual(cashierReceiptActivityRevision(receipt, { A106: 3 }), first);
  assert.notEqual(
    cashierReceiptActivityRevision({ ...receipt, status: "Completed" }, { A106: 2 }),
    first,
  );
});

test("settlement and history exports share preparation notes and honor the saved preference", () => {
  const bill = {
    ...cashierBillRequests[0],
    note: "Internal table context",
    preparationNotes: ["Order #R-1: No onion", "Order #R-1 · Paneer tikka: Mild spice"],
  };
  const payment = { id: "PREVIEW-NOTES", method: "Cash", reference: "", amount: 1240 };
  const receipt = buildCashierHistory(
    [bill],
    [],
    { [bill.id]: { status: "paid", payment } },
    {},
  )[0];
  const expected = ["Preparation notes:", ...bill.preparationNotes];
  assert.deepEqual(cashierReceiptPreparationLines(bill, true), expected);
  assert.deepEqual(cashierReceiptPreparationLines(receipt, true), expected);
  assert.deepEqual(cashierReceiptPreparationLines(bill, false), []);
  assert.deepEqual(cashierReceiptPreparationLines(receipt, false), []);
  assert.deepEqual(cashierReceiptPreparationLines(cashierBillRequests[0], true), []);
  assert.doesNotMatch(expected.join("\n"), /Internal table context/);
  assert.equal(receipt.amount, payment.amount);
  assert.match(receipt.note, /Payment recorded/);
});
