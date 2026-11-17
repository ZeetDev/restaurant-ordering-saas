import assert from "node:assert/strict";
import test from "node:test";

import { adminBillingSeed, adminRecordFilterSeed } from "../data/static/admin-records.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { adminActivity } from "./admin-activity.ts";
import { adminDashboardSummary } from "./admin-dashboard.ts";
import {
  adminOrdersCsv,
  buildAdminOrders,
  buildAdminPayments,
  filterAdminOrders,
  filterAdminPayments,
  previewBillingTotal,
  validateBillingSettings,
} from "./admin-records.ts";
import { cashierCollectionTotals } from "./cashier-history.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

const allDates = { ...adminRecordFilterSeed, from: "", to: "" };
const draft = () => structuredClone(adminBillingSeed);

test("Admin order details reconcile the saved rounding adjustment with the charged total", () => {
  const state = restaurantPreviewSeed();
  const source = state.orders[0];
  const order = {
    ...source,
    total: 472,
    customerOrder: {
      lines: [{ id: "rounded-dish", name: "Saved dish", quantity: 2, price: 220 }],
      subtotal: 440,
      serviceFee: 10,
      taxes: 22.25,
      roundOff: -0.25,
      total: 472,
      paymentStatus: "idle",
    },
  };
  const record = buildAdminOrders({ ...state, orders: [order] })[0];
  assert.equal(record.roundOff, -0.25);
  assert.equal(record.subtotal + record.serviceFee + record.taxes + record.roundOff, record.total);
  assert.equal(record.total, 472);
});

test("orders include current and historical visits without repeating a current order's event", () => {
  const state = restaurantPreviewSeed();
  const order = state.orders[0];
  state.history.push({
    ...state.history.find((row) => row.type === "order"),
    id: "same-event",
    referenceId: order.id,
    visitId: order.visitId,
    occurredAt: "2026-10-18T12:24:00+05:30",
  });
  const rows = buildAdminOrders(state);
  assert.equal(rows.filter((row) => row.id === order.id && row.visit === order.visitId).length, 1);
  assert.equal(new Set(rows.map((row) => row.key)).size, rows.length);
  const reused = state.history.find((row) => row.type === "order");
  state.history.push({
    ...reused,
    id: "other-visit",
    referenceId: order.id,
    visitId: "V-HIST-OTHER",
  });
  assert.ok(
    buildAdminOrders(state).some((row) => row.id === order.id && row.visit === "V-HIST-OTHER"),
  );
});

test("preparation never proves payment and history does not invent a paid outcome", () => {
  const state = restaurantPreviewSeed();
  const served = state.orders.find((row) => row.status === "Served");
  assert.equal(
    buildAdminOrders(state).find((row) => row.id === served.id).payment,
    "Due at settlement",
  );
  assert.ok(
    buildAdminOrders(state)
      .filter((row) => row.historical)
      .every((row) => row.payment === "Not recorded"),
  );
  const settled = {
    ...state,
    cashier: { ...state.cashier, settlements: { [`bill:${served.visitId}`]: { status: "paid" } } },
  };
  assert.equal(buildAdminOrders(settled).find((row) => row.id === served.id).payment, "Paid");
});

test("order details use immutable checkout prices and paid rejection requires refund review", () => {
  const state = restaurantPreviewSeed();
  const source = state.orders[0];
  const order = {
    ...source,
    status: "Rejected",
    rejectionReason: "Sold out",
    customerOrder: {
      lines: [
        { id: "dish", name: "Saved dish", quantity: 2, price: 200, instructions: "No onion" },
      ],
      subtotal: 400,
      serviceFee: 30,
      taxes: 20,
      total: 450,
      paymentStatus: "paid",
    },
  };
  const changed = {
    ...state,
    orders: [order],
    menu: { ...state.menu, items: state.menu.items.map((item) => ({ ...item, price: 999 })) },
  };
  const row = buildAdminOrders(changed)[0];
  assert.equal(row.lines[0].amount, 400);
  assert.equal(row.lines[0].instructions, "No onion");
  assert.equal(row.serviceFee, 30);
  assert.equal(row.taxes, 20);
  assert.equal(row.payment, "Refund review");
  assert.equal(row.reason, "Sold out");
  assert.equal(
    buildAdminOrders({
      ...changed,
      orders: [{ ...order, customerOrder: { ...order.customerOrder, refundStatus: "refunded" } }],
    })[0].payment,
    "Refunded",
  );
});

test("settling accepted orders never makes an unpaid rejected order require a refund", () => {
  const state = restaurantPreviewSeed();
  const rejected = {
    ...state.orders[0],
    status: "Rejected",
    rejectionReason: "Guest changed their mind",
  };
  for (const status of ["paid", "closed"]) {
    const settled = {
      ...state,
      orders: [rejected],
      cashier: { ...state.cashier, settlements: { [`bill:${rejected.visitId}`]: { status } } },
    };
    const row = buildAdminOrders(settled).find((entry) => entry.id === rejected.id);
    assert.equal(row.payment, "Not charged");
  }
});

test("order filters compose date, table/visit search, status, source and payment context", () => {
  const state = restaurantPreviewSeed();
  const all = buildAdminOrders(state);
  const target = all.find((row) => row.status === "Ready");
  const filtered = filterAdminOrders(all, {
    ...allDates,
    query: target.visit,
    status: target.status,
    source: target.source,
    payment: target.payment,
  });
  assert.ok(
    filtered.length &&
      filtered.every((row) => row.visit === target.visit && row.status === "Ready"),
  );
  assert.deepEqual(
    filterAdminOrders(all, { ...allDates, from: "2026-10-19", to: "2026-10-18" }),
    [],
  );
  assert.ok(
    filterAdminOrders(all, { ...allDates, to: "2026-10-17" }).every((row) => row.historical),
  );
});

test("Admin payment collections reconcile with the existing Cashier source and dashboard", () => {
  const state = restaurantPreviewSeed();
  const rows = buildAdminPayments(state);
  const service = filterAdminPayments(rows, adminRecordFilterSeed);
  assert.equal(cashierCollectionTotals(service).gross, adminDashboardSummary(state).collected);
  assert.equal(cashierCollectionTotals(service).refunds, 0);
  const previous = filterAdminPayments(rows, { ...allDates, from: "2026-10-17", to: "2026-10-17" });
  assert.deepEqual(cashierCollectionTotals(previous), { gross: 0, refunds: 300, net: -300 });
  assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
});

test("payment filters preserve pending and failed outcomes but exclude them from collections", () => {
  const rows = [
    {
      id: "R",
      date: "2026-10-18",
      time: "12:00",
      table: 7,
      visit: "V",
      method: "UPI",
      status: "Pending",
      cashier: "Person",
      reference: "REF",
      amount: 500,
      note: "Uncertain",
    },
  ];
  assert.equal(
    filterAdminPayments(rows, {
      ...allDates,
      query: "table 7",
      method: "UPI",
      status: "Pending",
      actor: "Person",
    }).length,
    1,
  );
  assert.equal(cashierCollectionTotals(rows).gross, 0);
  assert.equal(cashierCollectionTotals([{ ...rows[0], status: "Failed" }]).net, 0);
  assert.equal(filterAdminPayments(rows, { ...allDates, actor: "Other" }).length, 0);
});

test("order export includes the entire filtered dataset and neutralizes spreadsheet formulas", () => {
  const rows = buildAdminOrders(restaurantPreviewSeed());
  const csv = adminOrdersCsv(
    rows.map((row, index) =>
      index === 0 ? { ...row, id: "=CMD()", summary: 'Dish, "quoted"', note: "@bad" } : row,
    ),
  );
  assert.ok(rows.length > 8);
  assert.equal(csv.split("\r\n").length, rows.length + 1);
  assert.ok(csv.includes('"\'=CMD()"'));
  assert.ok(csv.includes('"Dish, ""quoted"""'));
  assert.ok(csv.includes('"\'@bad"'));
});

test("billing draft validates method choices, bounds and decimal precision", () => {
  assert.deepEqual(validateBillingSettings(draft()), {});
  for (const patch of [
    { serviceFee: "" },
    { serviceFee: "1.5" },
    { serviceFee: "1001" },
    { serviceFee: "-1" },
    { taxPercent: "31" },
    { taxPercent: "1.234" },
    { taxPercent: "NaN" },
    { receiptFooter: "a".repeat(121) },
    { guestMethods: { later: false, counter: false, upi: false } },
    { cashierMethods: { Cash: false, UPI: false, Other: false } },
    { guestMethods: { later: false, counter: false, upi: false, invented: true } },
    { cashierMethods: { Cash: false, UPI: false, Other: false, invented: true } },
  ])
    assert.ok(Object.keys(validateBillingSettings({ ...draft(), ...patch })).length);
});

test("sample calculation preserves rounding and handles empty/invalid subtotal safely", () => {
  assert.deepEqual(previewBillingTotal(draft(), 800), {
    subtotal: 800,
    roundOff: 0,
    serviceFee: 30,
    taxes: 40,
    total: 870,
  });
  assert.deepEqual(previewBillingTotal(draft(), 0), {
    subtotal: 0,
    roundOff: 0,
    serviceFee: 0,
    taxes: 0,
    total: 0,
  });
  assert.equal(previewBillingTotal({ ...draft(), taxPercent: "5.25" }, 100).taxes, 5.25);
  for (const subtotal of [NaN, Infinity, -1, 1.5, 1000001])
    assert.equal(previewBillingTotal(draft(), subtotal), null);
  assert.equal(previewBillingTotal({ ...draft(), serviceFee: "" }, 800), null);
});

test("saved billing proposal is revision protected and cannot rewrite any operational record", () => {
  const state = restaurantPreviewSeed();
  const settings = { ...draft(), serviceFee: "100", taxPercent: "12" };
  const next = apply(state, { type: "adminBillingDraft", settings, expectedRevision: 0 });
  assert.equal(next.billingDraft.revision, 1);
  assert.equal(next.billingDraft.settings.serviceFee, "100");
  for (const field of [
    "menu",
    "orders",
    "tables",
    "tokens",
    "cashier",
    "closedVisits",
    "pendingCheckoutDetails",
  ])
    assert.deepEqual(next[field], state[field]);
  assert.throws(
    () => apply(next, { type: "adminBillingDraft", settings, expectedRevision: 0 }),
    /changed/,
  );
  assert.throws(() =>
    apply(state, {
      type: "adminBillingDraft",
      settings: { ...settings, serviceFee: "bad" },
      expectedRevision: 0,
    }),
  );
  settings.serviceFee = "500";
  assert.equal(next.billingDraft.settings.serviceFee, "100");
});

test("order, receipt and settings activity revisions ignore elapsed time and ordering", () => {
  const state = restaurantPreviewSeed();
  const events = adminActivity(state);
  const changed = {
    ...state,
    tables: state.tables.map((row) => ({ ...row, minutes: row.minutes + 3 })),
    orders: [...state.orders].reverse(),
  };
  assert.deepEqual(adminActivity(changed), events);
  const saved = apply(state, { type: "adminBillingDraft", settings: draft(), expectedRevision: 0 });
  assert.equal(adminActivity(saved).find((event) => event.id === "config:billing").revision, "1");
  assert.ok(
    events.some((event) => event.id.startsWith("receipt:") && event.groups.includes("payments")),
  );
});

test("billing proposals survive shared journal replay without changing payments", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const a = createRestaurantPreviewStore();
  a.connect(storage);
  a.dispatch({
    type: "adminBillingDraft",
    settings: { ...draft(), taxPercent: "0" },
    expectedRevision: 0,
  });
  const b = createRestaurantPreviewStore();
  b.connect(storage);
  assert.deepEqual(b.getSnapshot(), a.getSnapshot());
  assert.equal(b.getSnapshot().billingDraft.settings.taxPercent, "0");
});
