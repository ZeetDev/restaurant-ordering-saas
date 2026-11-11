import assert from "node:assert/strict";
import test from "node:test";

import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import {
  adminConfigurationStatus,
  adminReviewSteps,
  validateAdminConfiguration,
} from "./admin-configuration.ts";
import { adminDashboardSummary, adminOrderingStatus } from "./admin-dashboard.ts";
import { adminPaymentSummary, buildAdminPayments } from "./admin-records.ts";
import {
  emptyCashierPaymentDraft,
  settleCashierPreview,
  validateCashierPayment,
} from "./cashier-bills.ts";
import { completeToken, newTokenDraft } from "./cashier-counter-tokens.ts";
import { adjustCustomerCartQuantity } from "./customer-cart-summary.ts";
import { createCheckout } from "./customer-checkout.ts";
import { buildManualOrder } from "./floor-manual-order.ts";
import { orderPricing, orderTaxLabel } from "./order-pricing.ts";
import {
  createRestaurantAlertTracker,
  restaurantRoleAlerts,
  restaurantSoundAllowed,
} from "./restaurant-alerts.ts";
import { previewCustomerMenu } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

function fresh() {
  return apply(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "BEHAVIOR-VISIT",
  });
}

test("Admin notification saves preserve Cashier station preferences and global switches still gate sound", () => {
  let state = fresh();
  state = {
    ...state,
    cashier: {
      ...state.cashier,
      preferences: {
        ...state.cashier.preferences,
        soundAlerts: true,
        billRequestAlerts: false,
        counterTokenAlerts: false,
      },
    },
  };
  const preferences = structuredClone(state.cashier.preferences);
  const value = {
    ...state.adminSetupDrafts.notifications.value,
    kitchenLabel: "Prep station",
    sound: true,
    billHandoffs: true,
  };
  state = apply(state, {
    type: "adminSetupDraft",
    kind: "notifications",
    value,
    expectedRevision: state.adminSetupDrafts.notifications.revision,
  });
  assert.deepEqual(state.cashier.preferences, preferences);
  const event = [
    {
      id: "bill:notification",
      revision: "1",
      kind: "billHandoffs",
      title: "Bill ready",
      description: "Table 6",
      href: "/cashier/bill-requests",
    },
  ];
  assert.equal(restaurantSoundAllowed(value, event, preferences.billRequestAlerts), false);
  assert.equal(restaurantSoundAllowed(value, event, true), true);
  assert.equal(restaurantSoundAllowed({ ...value, sound: false }, event, true), false);
  assert.equal(restaurantSoundAllowed({ ...value, billHandoffs: false }, event, true), false);
});

test("menu quantity changes respect checkout limits and preserve other cart lines", () => {
  const state = fresh();
  const menu = previewCustomerMenu(state);
  const cart = { "butter-chicken": 11, "fresh-lime-soda": 2 };
  const full = adjustCustomerCartQuantity(cart, "butter-chicken", 1);
  const repeated = adjustCustomerCartQuantity(full, "butter-chicken", 1);
  assert.equal(repeated["butter-chicken"], 12);
  assert.equal(repeated["fresh-lime-soda"], 2);
  assert.equal(cart["butter-chicken"], 11);
  const checkout = createCheckout(
    menu,
    "spice-garden",
    repeated,
    {},
    {
      instructions: "",
      needsCutlery: false,
    },
  );
  assert.equal(checkout.lines.find((line) => line.id === "butter-chicken").quantity, 12);
  assert.deepEqual(adjustCustomerCartQuantity({ "fresh-lime-soda": 1 }, "fresh-lime-soda", -1), {});
  assert.deepEqual(adjustCustomerCartQuantity({}, "fresh-lime-soda", -1), {});
});

test("billing labels follow the saved tax rate and checkout keeps its reviewed snapshot", () => {
  const state = fresh();
  const settings = { ...state.billingDraft.settings, taxPercent: "18", serviceFee: "0" };
  const menu = { ...previewCustomerMenu(state), billing: settings };
  const checkout = createCheckout(
    menu,
    "spice-garden",
    { "butter-chicken": 1 },
    {},
    {
      instructions: "",
      needsCutlery: false,
    },
  );
  assert.equal(orderTaxLabel(menu.billing), "Taxes (18%)");
  assert.equal(checkout.taxes, Math.round(checkout.subtotal * 18) / 100);
  settings.taxPercent = "0";
  assert.equal(orderTaxLabel(settings), "Taxes (0%)");
  assert.equal(orderTaxLabel(checkout.billingSettings), "Taxes (18%)");
  assert.equal(orderTaxLabel({ taxPercent: "7.5" }), "Taxes (7.5%)");
  assert.equal(orderTaxLabel(), "Taxes (5%)");

  const rounded = orderPricing(101, { ...settings, taxPercent: "5", roundOff: true });
  assert.equal(rounded.roundOff, -0.05);
  assert.equal(
    rounded.subtotal + rounded.serviceFee + rounded.taxes + rounded.roundOff,
    rounded.total,
  );
});
function checkout(state) {
  return {
    ...createCheckout(
      previewCustomerMenu(state),
      "spice-garden",
      { "butter-chicken": 1 },
      {},
      { instructions: "Keep the note", needsCutlery: false },
    ),
    visitId: "BEHAVIOR-VISIT",
  };
}
function guestOrder(state) {
  return {
    ...checkout(state),
    orderId: "BEHAVIOR-ORDER",
    submittedAt: 1,
    status: "awaiting-staff",
  };
}
function enabled(state) {
  return { ...state.adminSetupDrafts.notifications.value, sound: true };
}
function saveRules(state, patch) {
  return apply(state, {
    type: "adminSetupDraft",
    kind: "rules",
    value: { ...state.adminSetupDrafts.rules.value, ...patch },
    expectedRevision: state.adminSetupDrafts.rules.revision,
  });
}

test("required variant intent survives removing groups and blocks readiness and ordering", () => {
  const seed = fresh();
  const record = seed.optionGroups["paneer-tikka"];
  const state = apply(seed, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: [],
    expectedRevision: record.revision,
  });
  assert.equal(state.optionGroups["paneer-tikka"].requiresSelection, true);
  assert.equal(adminReviewSteps(state).find((step) => step.id === "options").available, false);
  assert.match(adminConfigurationStatus(state, "categories").description, /paneer/i);
  assert.equal(
    previewCustomerMenu(state).items.find((item) => item.id === "paneer-tikka").available,
    false,
  );
  const fixed = apply(state, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: record.groups,
    expectedRevision: record.revision + 1,
  });
  assert.equal(adminReviewSteps(fixed).find((step) => step.id === "options").available, true);
  const deliberate = apply(state, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: [],
    requiresSelection: false,
    expectedRevision: record.revision + 1,
  });
  assert.equal(
    previewCustomerMenu(deliberate).items.find((item) => item.id === "paneer-tikka").available,
    true,
  );
  assert.throws(
    () =>
      apply(deliberate, {
        type: "adminOptions",
        itemId: "paneer-tikka",
        groups: [],
        requiresSelection: true,
        expectedRevision: record.revision + 1,
      }),
    /changed/,
  );
});

test("saved settings still report missing device evidence and preserve review status", () => {
  let state = fresh();
  state = apply(state, {
    type: "adminSetupDraft",
    kind: "notifications",
    value: enabled(state),
    expectedRevision: 0,
  });
  assert.equal(adminConfigurationStatus(state, "notifications").ready, false);
  assert.match(adminConfigurationStatus(state, "notifications").description, /Register each role/);
  state = apply(state, {
    type: "adminSetupDraft",
    kind: "profile",
    value: state.adminSetupDrafts.profile.value,
    expectedRevision: 0,
  });
  assert.equal(adminConfigurationStatus(state, "profile").label, "Ready to review");
  const step = adminReviewSteps(state).find((row) => row.id === "profile");
  state = apply(state, {
    type: "adminSetupReview",
    id: "profile",
    expectedRevision: step.revision,
    checked: true,
  });
  assert.equal(adminConfigurationStatus(state, "profile").label, "Reviewed");
});

test("main QR switch and emergency pause produce one accurate dashboard state", () => {
  let state = fresh();
  assert.equal(adminOrderingStatus(state), "Open");
  state = saveRules(state, { customerOrdering: false });
  assert.equal(adminOrderingStatus(state), "Disabled");
  state = apply(state, { type: "ordering", paused: true });
  assert.equal(adminOrderingStatus(state), "Paused");
  state = apply(state, { type: "ordering", paused: false });
  assert.equal(adminOrderingStatus(state), "Disabled");
  assert.throws(() => apply(state, { type: "order", order: guestOrder(state) }), /disabled/);
});

test("staff activation is the only supported rule and old scan-confirm journals normalize safely", () => {
  const state = fresh();
  const rules = state.adminSetupDrafts.rules.value;
  assert.match(
    validateAdminConfiguration("rules", { ...rules, visitStart: "scan-confirm" }).visitStart,
    /activated by staff/,
  );
  assert.equal(
    saveRules(state, { visitStart: "scan-confirm" }).adminSetupDrafts.rules.value.visitStart,
    "staff",
  );
  assert.throws(() => saveRules(state, { visitStart: "unknown" }), /activated by staff/);
});

test("bill request immediately locks guest/manual/token food but preserves preparation and service", () => {
  let state = fresh();
  const order = guestOrder(state);
  state = apply(state, { type: "order", order });
  state = apply(state, { type: "requestBill", visitId: "BEHAVIOR-VISIT" });
  const before = structuredClone(state);
  for (const command of [
    { type: "order", order: { ...order, id: "late", orderId: "late" } },
    { type: "token", checkout: { ...order, id: "late-token" }, tokenId: "LATE" },
    {
      type: "checkoutPending",
      checkoutId: "late-pay",
      visitId: "BEHAVIOR-VISIT",
      checkout: { ...order, id: "late-pay" },
    },
  ])
    assert.throws(() => apply(state, command), /locked/);
  assert.deepEqual(state, before);
  const table = state.tables.find((row) => row.number === 6);
  assert.match(
    buildManualOrder(
      {
        visitId: table.visitId,
        key: "draft",
        lines: [{ itemId: "butter-chicken", quantity: 1, note: "Keep note" }],
        note: "Keep draft",
      },
      table,
      previewCustomerMenu(state).items,
      "manual",
    ).message,
    /locked/,
  );
  state = apply(state, {
    type: "request",
    request: {
      source: "Customer QR",
      id: "WATER",
      visitId: table.visitId,
      table: 6,
      label: "Water",
      message: "Please",
      image: "",
      minutes: 0,
      completed: false,
    },
  });
  for (const status of ["accepted", "preparing", "ready"])
    state = apply(state, { type: "kitchenTicket", id: order.orderId, status });
  state = apply(state, { type: "delivery", id: order.orderId, from: "Ready", at: 1 });
  state = apply(state, { type: "delivery", id: order.orderId, from: "Picked up", at: 2 });
  state = apply(state, { type: "handoff", visitId: table.visitId });
  assert.equal(state.tables.find((row) => row.number === 6).bill, "settling");
  assert.equal(state.requests.at(-1).id, "WATER");
});

test("manual UPI and Other references are optional but amount and receipt checks remain required", () => {
  const bill = { items: [{ name: "Dish", quantity: 1, amount: 100 }], charges: 0 };
  for (const method of ["UPI", "Other"]) {
    const draft = {
      ...emptyCashierPaymentDraft,
      method,
      reference: "",
      amountVerified: true,
      receiptVerified: true,
    };
    assert.equal(validateCashierPayment(bill, draft), null);
    assert.equal(settleCashierPreview(bill, { status: "unpaid" }, draft, "recorded", 100).ok, true);
    assert.ok(validateCashierPayment(bill, { ...draft, receiptVerified: false }));
    assert.ok(validateCashierPayment(bill, { ...draft, amountVerified: false }));
    assert.ok(validateCashierPayment(bill, { ...draft, reference: "a".repeat(181) }));
  }
});

test("counter prepayments count as collections, not paid visits, until final settlement", () => {
  let state = fresh();
  const saved = checkout(state);
  state = apply(state, {
    type: "token",
    tokenId: "PAY-OPEN",
    checkout: { ...saved, method: "counter" },
  });
  const before = adminDashboardSummary(state).paidVisits;
  const token = state.tokens.find((row) => row.id === "PAY-OPEN");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...draft.payment,
    cashReceived: "1000",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  state = apply(state, {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result } },
  });
  assert.equal(adminDashboardSummary(state).paidVisits, before);
  let receipts = buildAdminPayments(state).filter((row) => row.visit === "BEHAVIOR-VISIT");
  assert.equal(adminPaymentSummary(receipts).visits, 0);
  assert.equal(receipts[0].amount, saved.total);
  const order = state.orders.at(-1);
  for (const status of ["preparing", "ready"])
    state = apply(state, { type: "kitchenTicket", id: order.id, status });
  state = apply(state, { type: "delivery", id: order.id, from: "Ready", at: 1 });
  state = apply(state, { type: "delivery", id: order.id, from: "Picked up", at: 2 });
  state = apply(state, { type: "handoff", visitId: "BEHAVIOR-VISIT" });
  receipts = buildAdminPayments(state).filter((row) => row.visit === "BEHAVIOR-VISIT");
  const summary = adminPaymentSummary(receipts);
  assert.equal(summary.visits, 1);
  assert.equal(summary.average, saved.total);
  assert.equal(adminDashboardSummary(state).paidVisits, before + 1);
});

test("role alerts baseline fixtures/reconnects, obey all six switches and never change queues", () => {
  const seed = fresh();
  const settings = enabled(seed);
  const accepted = {
    ...seed,
    orders: [
      ...seed.orders,
      {
        id: "ALERT",
        visitId: "BEHAVIOR-VISIT",
        table: 6,
        status: "Accepted",
        revision: 1,
        readyMinutes: 0,
        minutes: 0,
        items: "Dish",
        total: 100,
      },
    ],
  };
  const trackers = Object.fromEntries(
    ["kitchen", "floor", "cashier"].map((role) => [role, createRestaurantAlertTracker()]),
  );
  for (const role of Object.keys(trackers))
    assert.deepEqual(
      trackers[role].advance("scope", restaurantRoleAlerts(seed, role), settings),
      [],
    );
  assert.equal(
    trackers.kitchen.advance("scope", restaurantRoleAlerts(accepted, "kitchen"), settings)[0].kind,
    "newOrders",
  );
  assert.deepEqual(
    trackers.kitchen.advance(
      "scope",
      restaurantRoleAlerts(structuredClone(accepted), "kitchen"),
      settings,
    ),
    [],
  );
  const ready = {
    ...accepted,
    orders: accepted.orders.map((order) =>
      order.id === "ALERT" ? { ...order, status: "Ready", revision: 2, minutes: 20 } : order,
    ),
    requests: [
      ...seed.requests,
      {
        id: "HELP",
        visitId: "BEHAVIOR-VISIT",
        table: 6,
        label: "Water",
        completed: false,
        revision: 1,
      },
    ],
  };
  assert.equal(
    trackers.kitchen.advance("scope", restaurantRoleAlerts(ready, "kitchen"), settings)[0].kind,
    "kitchenAttention",
  );
  assert.deepEqual(
    trackers.floor
      .advance("scope", restaurantRoleAlerts(ready, "floor"), settings)
      .map((event) => event.kind)
      .sort(),
    ["readyOrders", "serviceRequests"],
  );
  const cashier = {
    ...ready,
    tables: ready.tables.map((table) =>
      table.number === 6 ? { ...table, bill: "settling", billHandedOffAt: 2 } : table,
    ),
    tokens: [
      ...ready.tokens,
      {
        id: "COUNTER-ALERT",
        visit: "BEHAVIOR-VISIT",
        table: 6,
        revision: "1",
        items: [],
        charges: 0,
      },
    ],
  };
  assert.deepEqual(
    trackers.cashier
      .advance("scope", restaurantRoleAlerts(cashier, "cashier"), settings)
      .map((event) => event.kind)
      .sort(),
    ["billHandoffs", "counterTokens"],
  );
  for (const role of Object.keys(trackers)) {
    const tracker = createRestaurantAlertTracker();
    tracker.advance("scope", [], settings);
    const disabled = {
      ...settings,
      newOrders: false,
      kitchenAttention: false,
      readyOrders: false,
      serviceRequests: false,
      billHandoffs: false,
      counterTokens: false,
    };
    assert.deepEqual(tracker.advance("scope", restaurantRoleAlerts(cashier, role), disabled), []);
    assert.deepEqual(tracker.advance("scope", restaurantRoleAlerts(cashier, role), settings), []);
    assert.deepEqual(
      tracker.advance("new-epoch", restaurantRoleAlerts(cashier, role), settings),
      [],
    );
  }
  assert.equal(
    seed.orders.some((row) => row.id === "ALERT"),
    false,
  );
});

test("ready reminder uses the saved interval once without elapsed-time revision churn", () => {
  const state = fresh();
  const order = {
    id: "WAIT",
    visitId: "BEHAVIOR-VISIT",
    table: 6,
    status: "Ready",
    revision: 2,
    readyMinutes: 1,
    items: "Dish",
    total: 100,
  };
  const settings = enabled(state);
  const tracker = createRestaurantAlertTracker();
  tracker.advance("scope", restaurantRoleAlerts({ ...state, orders: [order] }, "floor"), settings);
  const waiting = { ...state, orders: [{ ...order, readyMinutes: 5 }] };
  assert.equal(
    tracker.advance("scope", restaurantRoleAlerts(waiting, "floor"), settings)[0].id,
    "ready-reminder:WAIT",
  );
  assert.deepEqual(
    tracker.advance(
      "scope",
      restaurantRoleAlerts({ ...waiting, orders: [{ ...order, readyMinutes: 6 }] }, "floor"),
      settings,
    ),
    [],
  );
});

test("required-option intent and billing locks survive journal replay", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  };
  const first = createRestaurantPreviewStore();
  first.connect(storage);
  first.dispatch({ type: "adminOptions", itemId: "paneer-tikka", groups: [], expectedRevision: 1 });
  first.dispatch({ type: "startVisit", table: 6, guests: 1, visitId: "REPLAY-BILL" });
  first.dispatch({ type: "requestBill", visitId: "REPLAY-BILL" });
  const second = createRestaurantPreviewStore();
  second.connect(storage);
  assert.deepEqual(second.getSnapshot(), first.getSnapshot());
  assert.equal(
    adminReviewSteps(second.getSnapshot()).find((step) => step.id === "options").available,
    false,
  );
});

test("readiness cannot approve a menu hidden behind an empty visible category", () => {
  const state = fresh();
  const categories = state.adminSetupDrafts.categories.value.map((category) => ({
    ...category,
    visible: false,
  }));
  categories.push({ id: "empty", name: "Empty", description: "", visible: true });
  const hidden = apply(state, {
    type: "adminSetupDraft",
    kind: "categories",
    value: categories,
    expectedRevision: 0,
  });
  assert.equal(previewCustomerMenu(hidden).items.filter((item) => item.visible).length, 0);
  assert.equal(adminReviewSteps(hidden).find((step) => step.id === "menu").available, false);
  assert.equal(adminConfigurationStatus(hidden, "categories").ready, false);
  const restored = apply(hidden, {
    type: "adminSetupDraft",
    kind: "categories",
    value: categories.map((category) => ({
      ...category,
      visible: category.id === "mains" || category.visible,
    })),
    expectedRevision: 1,
  });
  assert.equal(adminReviewSteps(restored).find((step) => step.id === "menu").available, true);
});

test("Kitchen attention sound remains independent of the new-order event switch", () => {
  const state = fresh();
  const settings = { ...enabled(state), newOrders: false, kitchenAttention: true };
  const events = [
    {
      id: "attention:test",
      revision: "1",
      kind: "kitchenAttention",
      title: "Attention",
      description: "Review",
      href: "/kitchen",
    },
  ];
  assert.equal(restaurantSoundAllowed(settings, events, true), true);
  assert.equal(
    restaurantSoundAllowed(settings, [{ ...events[0], kind: "newOrders" }], true),
    false,
  );
  assert.equal(
    restaurantSoundAllowed({ ...settings, kitchenAttention: false }, events, true),
    false,
  );
  assert.equal(restaurantSoundAllowed({ ...settings, sound: false }, events, true), false);
  assert.equal(restaurantSoundAllowed(settings, events, false), false);
});
