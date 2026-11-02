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
