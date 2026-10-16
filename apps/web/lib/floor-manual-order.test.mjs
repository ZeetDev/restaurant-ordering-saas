import assert from "node:assert/strict";
import { test } from "node:test";

import { floorDashboardTables } from "../data/static/floor-staff-dashboard.ts";
import { customerMenu } from "../data/static/customer-menu.ts";

import {
  buildManualOrder,
  createManualOrderSubmitter,
  floorManualOrderLimits,
  validateManualOrder,
} from "./floor-manual-order.ts";
import { floorStaffActivity } from "./floor-staff-activity.ts";

const floorStaffMenu = customerMenu.items;
const table = floorDashboardTables.find((entry) => entry.visitId && entry.bill === "open");
const draft = () => ({
  visitId: table.visitId,
  key: "demo-submission",
  lines: [
    { itemId: "paneer-tikka", quantity: 2, note: "No onion" },
    { itemId: "fresh-lime-soda", quantity: 1, note: "" },
  ],
  note: "Serve together",
});

test("manual orders use catalog prices, retain notes, and enter the visit as Accepted", () => {
  const result = buildManualOrder({ ...draft(), total: 1 }, table, floorStaffMenu, "M-001");
  assert.equal(result.ok, true);
  assert.equal(result.order.total, 770);
  assert.equal(result.order.status, "Accepted");
  assert.equal(result.order.table, table.number);
  assert.equal(result.order.items, "2 × Charred paneer tikka · 1 × Fresh lime soda");
  assert.match(result.order.note, /Serve together.*Charred paneer tikka: No onion/);
  const event = floorStaffActivity([table], [result.order], []).find(
    (entry) => entry.id === "order:M-001",
  );
  assert.ok(event.groups.includes(`table-orders:${table.number}`));
  assert.ok(!event.groups.includes("ready-to-serve"));
});

test("free, ended, replaced, and settlement-locked visits cannot receive orders", () => {
  for (const visit of [
    undefined,
    { ...table, visitId: null },
    { ...table, visitId: "replacement-visit" },
    { ...table, bill: "settling" },
  ]) {
    assert.equal(buildManualOrder(draft(), visit, floorStaffMenu, "M-001").ok, false);
  }
});

test("sold-out, missing, duplicate, malformed, and excessive items fail validation", () => {
  const base = draft();
  for (const quantity of [0, -1, 1.5, NaN, Infinity, floorManualOrderLimits.quantity + 1]) {
    assert.ok(
      validateManualOrder(
        { ...base, lines: [{ ...base.lines[0], quantity }] },
        table,
        floorStaffMenu,
      ),
    );
  }
  for (const lines of [
    [],
    [{ itemId: "missing", quantity: 1, note: "" }],
    [base.lines[0], base.lines[0]],
    [{ ...base.lines[0], note: "x".repeat(181) }],
  ]) {
    assert.ok(validateManualOrder({ ...base, lines }, table, floorStaffMenu));
  }
  assert.ok(validateManualOrder({ ...base, note: "x".repeat(301) }, table, floorStaffMenu));
  assert.ok(validateManualOrder({ ...base, key: "" }, table, floorStaffMenu));
  assert.match(
    validateManualOrder(
      base,
      table,
      floorStaffMenu.map((item) =>
        item.id === "paneer-tikka" ? { ...item, available: false } : item,
      ),
    ),
    /Charred paneer tikka is sold out/,
  );
});

test("retries return one order, while modified key reuse is rejected", () => {
  const send = createManualOrderSubmitter();
  const first = send(draft(), table, floorStaffMenu, true);
  assert.equal(first.ok, true);
  assert.deepEqual(send(draft(), table, floorStaffMenu, true), first);
  assert.equal(
    send({ ...draft(), note: "Changed after sending" }, table, floorStaffMenu, true).ok,
    false,
  );
  const next = send({ ...draft(), key: "next-submission" }, table, floorStaffMenu, true);
  assert.match(next.order.id, /-002$/);
  assert.notEqual(
    createManualOrderSubmitter()(draft(), table, floorStaffMenu, true).order.id,
    first.order.id,
  );
});

test("offline retry preserves the draft and revalidates availability and visit state", () => {
  const send = createManualOrderSubmitter();
  const work = draft();
  const snapshot = structuredClone(work);
  assert.equal(send(work, table, floorStaffMenu, false).ok, false);
  assert.equal(send(work, { ...table, bill: "settling" }, floorStaffMenu, true).ok, false);
  assert.equal(
    send(
      work,
      table,
      floorStaffMenu.map((item) =>
        item.id === "paneer-tikka" ? { ...item, available: false } : item,
      ),
      true,
    ).ok,
    false,
  );
  assert.deepEqual(work, snapshot);
  assert.match(send(work, table, floorStaffMenu, true).order.id, /-001$/);
});
