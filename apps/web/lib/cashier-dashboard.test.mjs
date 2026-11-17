import assert from "node:assert/strict";
import test from "node:test";

import {
  cashierBillRequests,
  cashierCollected,
  cashierCounterTokens,
  cashierCounts,
  cashierDashboardRecords,
  cashierPaymentMix,
  cashierPreviewActivity,
  cashierReceipts,
  cashierRecordTotal,
  cashierUnpaidVisits,
} from "../data/static/cashier-dashboard.ts";

import { sortCashierByWait } from "./cashier-bills.ts";

test("dashboard, navigation, and payment mix reconcile to the same fixtures", () => {
  assert.equal(cashierCounts.billRequests, cashierBillRequests.length);
  assert.equal(cashierCounts.counterTokens, cashierCounterTokens.length);
  assert.equal(
    cashierCollected,
    cashierReceipts.reduce((sum, row) => sum + row.amount, 0),
  );
  assert.equal(
    cashierPaymentMix.reduce((sum, row) => sum + row.amount, 0),
    cashierCollected,
  );
  assert.equal(cashierCollected, 16970);
  assert.deepEqual(cashierBillRequests.map(cashierRecordTotal), [1240, 980, 720, 580, 420, 750]);
  assert.deepEqual(cashierCounterTokens.map(cashierRecordTotal), [340, 680, 420, 440, 400, 260]);
  assert.deepEqual(cashierUnpaidVisits.map(cashierRecordTotal), [540, 320, 610, 800, 840]);
});

test("waiting queues are oldest first and preview resources have unique identities", () => {
  for (const queue of [cashierBillRequests, cashierCounterTokens, cashierUnpaidVisits]) {
    assert.deepEqual(
      queue.map((row) => row.minutes),
      queue.map((row) => row.minutes).toSorted((a, b) => b - a),
    );
  }
  assert.equal(
    new Set(cashierDashboardRecords.map((row) => row.id)).size,
    cashierDashboardRecords.length,
  );
});

test("dashboard queues sort the live projection by bill wait or visit age without mutation", () => {
  const rows = [
    { id: "table-1", minutes: 12, visitMinutes: 26, revision: "1" },
    { id: "table-2", minutes: 5, visitMinutes: 36, revision: "2" },
    { id: "table-8", minutes: 8, visitMinutes: 74, revision: "3" },
    { id: "legacy", minutes: 30, revision: "4" },
  ];
  const original = structuredClone(rows);
  assert.deepEqual(
    sortCashierByWait(rows).map((row) => row.id),
    ["legacy", "table-1", "table-8", "table-2"],
  );
  assert.deepEqual(
    sortCashierByWait(rows, "visitMinutes").map((row) => row.id),
    ["table-8", "table-2", "legacy", "table-1"],
  );
  assert.deepEqual(rows, original);
  assert.equal(sortCashierByWait(rows, "visitMinutes")[0], rows[2]);
  assert.deepEqual(sortCashierByWait([]), []);
});

test("each record has one stable revision and the matching navigation activity group", () => {
  for (const record of cashierDashboardRecords) {
    const matching = cashierPreviewActivity.filter((event) => event.id === record.id);
    assert.equal(matching.length, 1);
    assert.equal(matching[0].revision, record.revision);
    assert.ok(matching[0].groups.includes("dashboard"));
    assert.ok(
      matching[0].groups.includes(
        record.kind === "bill"
          ? "bill-requests"
          : record.kind === "token"
            ? "counter-tokens"
            : "unpaid-visits",
      ),
    );
  }
});
