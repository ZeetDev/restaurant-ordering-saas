import assert from "node:assert/strict";
import test from "node:test";

import {
  activityToken,
  createActivityReadStore,
} from "../../../packages/ui/src/lib/activity-store.ts";
import { customerMenu } from "../data/static/customer-menu.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { buildAdminOrders } from "./admin-records.ts";
import { emptyCashierPaymentDraft, settleCashierPreview } from "./cashier-bills.ts";
import { completeToken, newTokenDraft } from "./cashier-counter-tokens.ts";
import { buildCashierHistory } from "./cashier-history.ts";
import { customerActivity } from "./customer-activity.ts";
import { isConnectedCustomerPreview } from "./customer-cart.ts";
import { createCheckout } from "./customer-checkout.ts";
import { customerCheckoutAdapter } from "./customer-checkout-adapter.ts";
import { customerPreviewTableNumber, customerTablePreviewSlug } from "./customer-table-preview.ts";
import { customerVisitAdapter } from "./customer-visit-adapter.ts";
import { floorStaffActivity } from "./floor-staff-activity.ts";
import { previewCounterTokens } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore, restaurantPreview } from "./restaurant-preview.ts";
import {
  applyPreviewCommand,
  customerVisitOrders,
  emptyVisitClosureIssue,
  previewBills,
  previewCustomerRequest,
  previewPendingCheckout,
} from "./restaurant-preview-model.ts";

test("table QR namespaces retain their table identity and reject malformed codes", () => {
  for (const number of [1, 4, 6, 7, 999]) {
    assert.equal(customerPreviewTableNumber(customerTablePreviewSlug(number)), number);
  }
  assert.equal(customerPreviewTableNumber("spice-garden"), 7);
  for (const number of [0, -1, 1000, 2.5, NaN])
    assert.throws(() => customerTablePreviewSlug(number), /Invalid/);
  for (const slug of [
    "table-preview-0",
    "table-preview-04",
    "table-preview-1000",
    "table-preview-x",
  ])
    assert.throws(() => customerPreviewTableNumber(slug), /Invalid/);
});

test("QR guest orders and requests reach only their table and retain visit privacy after closure", async () => {
  const { customerPreviewContext, initializeCustomerDesignPreview, finishCustomerPreview } =
    await import("./customer-cart.ts");
  restaurantPreview.dispatch({ type: "reset" });
  const slug = customerTablePreviewSlug(6);
  assert.equal(customerPreviewContext(slug).visitId, "");
  await assert.rejects(
    () =>
      customerVisitAdapter.sendServiceRequest({
        restaurantSlug: slug,
        optionId: "water",
        label: "Water",
        message: "Before visit",
      }),
    /ended/,
  );
  restaurantPreview.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "QR-TABLE-6" });
  initializeCustomerDesignPreview(slug);
  const context = customerPreviewContext(slug);
  assert.equal(context.tableNumber, 6);
  assert.equal(context.visitId, "QR-TABLE-6");
  assert.notEqual(context.key, customerPreviewContext("spice-garden").key);
  const checkout = {
    ...createCheckout(
      customerMenu,
      slug,
      { "paneer-tikka": 1 },
      {},
      { instructions: "QR table 6", needsCutlery: false },
    ),
    visitId: context.visitId,
    tableNumber: context.tableNumber,
    tableLabel: "Table 6",
  };
  const order = await customerCheckoutAdapter.submitOrder(checkout);
  assert.equal(order.tableNumber, 6);
  assert.equal(order.tableLabel, "Table 6");
  assert.equal(
    restaurantPreview.getSnapshot().orders.find((row) => row.id === order.orderId).table,
    6,
  );
  assert.ok(
    !customerVisitOrders(
      restaurantPreview.getSnapshot(),
      customerPreviewContext("spice-garden").visitId,
      "spice-garden",
    ).some((row) => row.orderId === order.orderId),
  );
  const request = await customerVisitAdapter.sendServiceRequest({
    restaurantSlug: slug,
    optionId: "water",
    label: "Water",
    message: "Two glasses",
  });
  assert.equal(
    restaurantPreview.getSnapshot().requests.find((row) => row.id === request.id).table,
    6,
  );
  restaurantPreview.dispatch({
    type: "rows",
    field: "requests",
    rows: [{ key: request.id, changes: { completed: true, revision: 1 } }],
  });
  for (const status of ["accepted", "preparing", "ready"])
    restaurantPreview.dispatch({ type: "kitchenTicket", id: order.orderId, status });
  for (const from of ["Ready", "Picked up"])
    restaurantPreview.dispatch({ type: "delivery", id: order.orderId, from, at: 1 });
  await customerVisitAdapter.requestBill(slug);
  await assert.rejects(
    () => customerCheckoutAdapter.submitOrder({ ...checkout, id: "LOCKED-QR" }),
    /locked/,
  );
  restaurantPreview.dispatch({ type: "handoff", visitId: context.visitId });
  const bill = previewBills(restaurantPreview.getSnapshot()).find(
    (row) => row.visit === context.visitId,
  );
  const paid = settleCashierPreview(
    bill,
    { status: "unpaid" },
    {
      ...emptyCashierPaymentDraft,
      cashReceived: "400",
      amountVerified: true,
      receiptVerified: true,
    },
    "recorded",
    366,
  ).settlement;
  restaurantPreview.patchCashier({
    ...restaurantPreview.getSnapshot().cashier,
    settlements: { [bill.id]: paid },
  });
  restaurantPreview.patchCashier({
    ...restaurantPreview.getSnapshot().cashier,
    settlements: { [bill.id]: { ...paid, status: "closed" } },
  });
  assert.equal(customerPreviewContext(slug).visitId, context.visitId);
  finishCustomerPreview(slug);
  assert.equal(customerPreviewContext(slug).visitId, "");
  assert.equal(
    restaurantPreview.getSnapshot().tables.find((row) => row.number === 6).visitId,
    null,
  );
  restaurantPreview.dispatch({ type: "startVisit", table: 6, guests: 1, visitId: "QR-NEXT-6" });
  initializeCustomerDesignPreview(slug);
  assert.equal(customerPreviewContext(slug).visitId, "QR-NEXT-6");
  assert.equal(customerVisitOrders(restaurantPreview.getSnapshot(), "QR-NEXT-6", slug).length, 0);
  restaurantPreview.dispatch({ type: "reset" });
});

test("customer payment labels agree with rejected-order charges and retain completed refunds", async () => {
  const state = restaurantPreviewSeed();
  const visitId = state.tables.find((table) => table.number === 4).visitId;
  const order = {
    ...pendingCheckout("rejected-charge"),
    orderId: "REJECTED-CHARGE",
    visitId,
    status: "rejected",
    method: "later",
    paymentStatus: "idle",
  };
  const row = {
    ...state.orders[0],
    id: order.orderId,
    visitId,
    table: 4,
    status: "Rejected",
    customerOrder: order,
    rejectionReason: "Sold out",
  };
  state.orders.push(row);
  for (const status of ["paid", "closed"]) {
    state.cashier.settlements[`bill:${visitId}`] = {
      status,
      payment: { id: "SETTLED", method: "Cash", amount: 1480, reference: "" },
    };
    const projected = customerVisitOrders(state, visitId, "spice-garden").find(
      (entry) => entry.orderId === row.id,
    );
    assert.equal(projected.paymentStatus, "idle");
    assert.equal(projected.settlementMethod, undefined);
    assert.equal(
      buildAdminOrders(state).find((entry) => entry.id === row.id).payment,
      "Not charged",
    );
    const { customerOrderPaymentLabel } = await import("./customer-checkout.ts");
    assert.equal(customerOrderPaymentLabel(projected), "Not charged");
    row.customerOrder = {
      ...order,
      method: "upi",
      paymentStatus: "paid",
      refundStatus: "refunded",
    };
    const refunded = customerVisitOrders(state, visitId, "spice-garden").find(
      (entry) => entry.orderId === row.id,
    );
    assert.equal(refunded.refundStatus, "refunded");
    assert.equal(refunded.settlementMethod, undefined);
    assert.equal(customerOrderPaymentLabel(refunded), "Refunded");
    row.customerOrder = order;
  }
});

test("customer prepayments keep their own method when a later bill uses another method", async () => {
  let state = applyPreviewCommand(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "RECOVER-VISIT",
  });
  const checkout = { ...pendingCheckout("prepaid-cash"), method: "counter", paymentStatus: "idle" };
  state = applyPreviewCommand(state, { type: "token", checkout, tokenId: "CASH-PREPAID" });
  const token = previewCounterTokens(state).find((entry) => entry.id === "CASH-PREPAID");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "500",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result } },
  });
  state.cashier.settlements["bill:RECOVER-VISIT"] = {
    status: "paid",
    payment: { id: "LATER-UPI", method: "UPI", amount: 366, reference: "FINAL" },
  };
  const order = customerVisitOrders(state, "RECOVER-VISIT", "spice-garden")[0];
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.settlementMethod, "Cash");
  const { customerOrderPaymentLabel } = await import("./customer-checkout.ts");
  assert.equal(customerOrderPaymentLabel(order), "Paid · Cash");
});

test("paid closure rejects newly arrived service work in stale tabs and records one searchable history event", () => {
  const storage = browserStorage();
  const cashier = createRestaurantPreviewStore();
  const floor = createRestaurantPreviewStore();
  cashier.connect(storage);
  floor.connect(storage);
  const bill = previewBills(cashier.getSnapshot()).find((entry) => entry.table === 4);
  const paid = settleCashierPreview(
    bill,
    { status: "unpaid" },
    {
      ...emptyCashierPaymentDraft,
      cashReceived: "2000",
      amountVerified: true,
      receiptVerified: true,
    },
    "recorded",
    1480,
  ).settlement;
  cashier.patchCashier({ ...cashier.getSnapshot().cashier, settlements: { [bill.id]: paid } });
  const staleClose = {
    ...cashier.getSnapshot().cashier,
    settlements: { [bill.id]: { ...paid, status: "closed" } },
  };
  floor.dispatch({
    type: "request",
    request: {
      id: "LATE-WATER",
      visitId: bill.visit,
      table: 4,
      label: "Water",
      message: "Two glasses",
      image: "/images/service/water.png",
      minutes: 0,
      completed: false,
    },
  });
  const journalSize = storage.length;
  assert.throws(() => cashier.patchCashier(staleClose), /service requests/i);
  assert.equal(storage.length, journalSize);
  assert.equal(cashier.getSnapshot().cashier.settlements[bill.id].status, "paid");
  assert.equal(
    cashier.getSnapshot().tables.find((entry) => entry.number === 4).visitId,
    bill.visit,
  );
  assert.equal(
    cashier.getSnapshot().requests.find((entry) => entry.id === "LATE-WATER").completed,
    false,
  );
  floor.dispatch({
    type: "rows",
    field: "requests",
    rows: [{ key: "LATE-WATER", changes: { completed: true, revision: 1 } }],
  });
  cashier.patchCashier(staleClose);
  floor.refresh();
  const history = floor
    .getSnapshot()
    .history.filter((entry) => entry.type === "visit" && entry.visitId === bill.visit);
  assert.equal(history.length, 1);
  assert.equal(history[0].actor, "Cashier · preview");
  assert.equal(history[0].tableNumber, 4);
  assert.equal(history[0].amount, 1480);
  assert.equal(history[0].result, "completed");
  const event = floorStaffActivity([], [], [], history)[0];
  assert.ok(event.groups.includes("history"));
  cashier.patchCashier({ ...cashier.getSnapshot().cashier });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.deepEqual(
    restored.getSnapshot().history.filter((entry) => entry.visitId === bill.visit),
    history,
  );
  restored.dispatch({ type: "startVisit", table: 4, guests: 1, visitId: "NEXT-VISIT" });
  restored.patchCashier({
    ...restored.getSnapshot().cashier,
    settlements: {
      ...restored.getSnapshot().cashier.settlements,
      [bill.id]: { ...paid, status: "closed" },
    },
  });
  assert.equal(
    restored.getSnapshot().tables.find((entry) => entry.number === 4).visitId,
    "NEXT-VISIT",
  );
  assert.equal(
    restored
      .getSnapshot()
      .history.filter((entry) => entry.visitId === bill.visit && entry.type === "visit").length,
    1,
  );
});

test("gallery ordering links and feedback destinations stay isolated during actual guest actions", async () => {
  const { customerCheckoutOrderingScreens, customerCheckoutPreviewBase } =
    await import("../data/static/customer-checkout-preview.ts");
  assert.ok(Array.isArray(customerCheckoutOrderingScreens));
  const { customerDesignFeedback } = await import("../data/static/customer-design-preview.ts");
  const destinations = [
    ...customerCheckoutOrderingScreens.map((screen) => screen.href),
    ...customerDesignFeedback.map(
      (screen) => `${customerCheckoutPreviewBase}${screen.destination}`,
    ),
  ];
  const before = restaurantPreview.getSnapshot();
  for (const href of destinations) {
    const slug = href.split("/")[2];
    assert.equal(slug, "checkout-preview");
    assert.equal(isConnectedCustomerPreview(slug), false);
    const request = await customerVisitAdapter.sendServiceRequest({
      restaurantSlug: slug,
      optionId: "water",
      label: "Water",
      message: "Isolated gallery request",
    });
    assert.ok(request.id);
    const checkout = {
      ...pendingCheckout(`gallery-${href}`),
      restaurantSlug: slug,
      method: "later",
      paymentStatus: "idle",
    };
    await customerCheckoutAdapter.submitOrder(checkout);
    await customerVisitAdapter.requestBill(slug);
    assert.strictEqual(restaurantPreview.getSnapshot(), before);
  }
  assert.equal(isConnectedCustomerPreview("spice-garden"), true);
});

test("Cashier can close an unused visit without payment and replay cannot close its replacement", () => {
  const storage = browserStorage();
  const store = createRestaurantPreviewStore();
  store.connect(storage);
  store.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "UNUSED-VISIT" });
  assert.equal(emptyVisitClosureIssue(store.getSnapshot(), "UNUSED-VISIT"), null);
  store.dispatch({ type: "closeEmptyVisit", visitId: "UNUSED-VISIT" });
  const closed = store.getSnapshot();
  const table = closed.tables.find((row) => row.number === 6);
  assert.equal(table.visitId, null);
  assert.equal(table.guests, 0);
  assert.equal(closed.closedVisits["UNUSED-VISIT"].visitId, "UNUSED-VISIT");
  assert.deepEqual(closed.cashier.settlements["bill:UNUSED-VISIT"], { status: "closed" });
  assert.equal(
    closed.history.filter((row) => row.id === "visit:UNUSED-VISIT:closed-empty").length,
    1,
  );
  assert.equal(
    buildCashierHistory(
      previewBills(closed),
      [],
      closed.cashier.settlements,
      {},
      closed.orders,
    ).some((row) => row.visit === "UNUSED-VISIT"),
    false,
  );
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.deepEqual(restored.getSnapshot().closedVisits, closed.closedVisits);
  restored.dispatch({ type: "startVisit", table: 6, guests: 3, visitId: "REPLACEMENT-VISIT" });
  restored.dispatch({ type: "closeEmptyVisit", visitId: "UNUSED-VISIT" });
  assert.equal(
    restored.getSnapshot().tables.find((row) => row.number === 6).visitId,
    "REPLACEMENT-VISIT",
  );
  assert.equal(
    restored.getSnapshot().history.filter((row) => row.id === "visit:UNUSED-VISIT:closed-empty")
      .length,
    1,
  );
});

test("unused visit closure protects outstanding orders, service work, checkout, tokens and payments", () => {
  const state = applyPreviewCommand(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "GUARDED-EMPTY",
  });
  const variants = [
    {
      ...state,
      orders: [...state.orders, { ...state.orders[0], visitId: "GUARDED-EMPTY", status: "New" }],
    },
    {
      ...state,
      orders: [
        ...state.orders,
        { ...state.orders[0], visitId: "GUARDED-EMPTY", status: "Rejected" },
      ],
    },
    {
      ...state,
      requests: [
        ...state.requests,
        { ...state.requests[0], visitId: "GUARDED-EMPTY", completed: false },
      ],
    },
    { ...state, pendingCheckouts: { waiting: "GUARDED-EMPTY" } },
    {
      ...state,
      tokens: [
        ...state.tokens,
        { ...state.tokens[0], id: "WAITING-TOKEN", visit: "GUARDED-EMPTY" },
      ],
    },
    ...["pending", "paid", "closed"].map((status) => ({
      ...state,
      cashier: { ...state.cashier, settlements: { "bill:GUARDED-EMPTY": { status } } },
    })),
    {
      ...state,
      cashier: {
        ...state.cashier,
        settlements: { "bill:GUARDED-EMPTY": { status: "unpaid", payment: { id: "PAYMENT" } } },
      },
    },
  ];
  for (const blocked of variants) {
    assert.equal(typeof emptyVisitClosureIssue(blocked, "GUARDED-EMPTY"), "string");
    assert.throws(() =>
      applyPreviewCommand(blocked, { type: "closeEmptyVisit", visitId: "GUARDED-EMPTY" }),
    );
    assert.equal(blocked.tables.find((row) => row.number === 6).visitId, "GUARDED-EMPTY");
  }
  assert.throws(
    () => applyPreviewCommand(state, { type: "closeEmptyVisit", visitId: "MISSING" }),
    /no longer active/,
  );
});

test("bill reopening preserves the visit and creates new activity for each explicit request cycle", () => {
  const storage = browserStorage();
  const store = createRestaurantPreviewStore();
  store.connect(storage);
  store.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "REOPEN-VISIT" });
  const originalOrders = store.getSnapshot().orders;
  const originalNote = store.getSnapshot().tables.find((row) => row.number === 6).note;
  const customerBill = (state) => {
    const table = state.tables.find((row) => row.number === 6);
    return customerActivity([], {
      visitId: table.visitId,
      status: "active",
      billStatus: table.bill === "open" ? "idle" : table.bill,
      billRevision: table.billRevision,
    })[0];
  };
  const floorBill = (state) =>
    floorStaffActivity(state.tables, state.orders, state.requests).find(
      (row) => row.id === "bill:6",
    );
  store.dispatch({ type: "requestBill", visitId: "REOPEN-VISIT" });
  const first = store.getSnapshot();
  store.dispatch({ type: "requestBill", visitId: "REOPEN-VISIT" });
  assert.equal(customerBill(store.getSnapshot()).revision, customerBill(first).revision);
  const cancel = {
    type: "cancelBill",
    visitId: "REOPEN-VISIT",
    expectedStatus: "requested",
    expectedRevision: first.tables.find((row) => row.number === 6).billRevision,
  };
  store.dispatch(cancel);
  const reopened = store.getSnapshot();
  assert.equal(reopened.tables.find((row) => row.number === 6).bill, "open");
  assert.deepEqual(reopened.orders, originalOrders);
  assert.equal(reopened.tables.find((row) => row.number === 6).note, originalNote);
  assert.equal(floorBill(reopened).groups.includes("bill-handoff"), false);
  store.dispatch(cancel);
  assert.equal(customerBill(store.getSnapshot()).revision, customerBill(reopened).revision);
  store.dispatch({ type: "requestBill", visitId: "REOPEN-VISIT" });
  const second = store.getSnapshot();
  assert.throws(() => store.dispatch(cancel), /stage changed/);
  assert.notEqual(customerBill(first).revision, customerBill(second).revision);
  assert.notEqual(floorBill(first).revision, floorBill(second).revision);
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.equal(customerBill(restored.getSnapshot()).revision, customerBill(second).revision);
});

test("only an unchanged unpaid settlement can reopen; orders and notes survive", () => {
  const state = restaurantPreviewSeed();
  const table = state.tables.find((row) => row.number === 4);
  const command = {
    type: "cancelBill",
    visitId: table.visitId,
    expectedStatus: "settling",
    expectedRevision: table.billRevision ?? 0,
  };
  const billId = `bill:${table.visitId}`;
  assert.equal(table.bill, "settling");
  const reopened = applyPreviewCommand(state, command);
  assert.equal(reopened.tables.find((row) => row.number === 4).bill, "open");
  assert.deepEqual(reopened.orders, state.orders);
  assert.equal(reopened.tables.find((row) => row.number === 4).note, table.note);
  assert.equal(reopened.cashier.settlements[billId], undefined);
  assert.throws(
    () => applyPreviewCommand(state, { ...command, expectedStatus: "requested" }),
    /stage changed/,
  );
  for (const settlement of [
    { status: "pending" },
    { status: "paid" },
    { status: "closed" },
    { status: "unpaid", payment: { id: "PAYMENT" } },
  ]) {
    const paidState = {
      ...state,
      cashier: { ...state.cashier, settlements: { [billId]: settlement } },
    };
    assert.throws(() => applyPreviewCommand(paidState, command), /payment/);
  }
  assert.throws(
    () => applyPreviewCommand({ ...state, pendingCheckouts: { waiting: table.visitId } }, command),
    /unfinished/,
  );
});

function browserStorage() {
  const values = new Map();
  return {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}
function pendingCheckout(id = "recover-checkout") {
  return {
    ...createCheckout(
      customerMenu,
      "spice-garden",
      { "paneer-tikka": 1 },
      { "paneer-tikka": "Mild spice" },
      { instructions: "No onion", needsCutlery: false },
    ),
    id,
    visitId: "RECOVER-VISIT",
    tableNumber: 6,
    tableLabel: "Table 6",
    method: "upi",
    paymentStatus: "pending",
    paymentReference: "REVIEW-UPI",
    paymentStartedAt: 1,
  };
}

test("a stale cashier cannot replace a pending bill payment and replay retains its identity", () => {
  const storage = browserStorage();
  const a = createRestaurantPreviewStore();
  const b = createRestaurantPreviewStore();
  a.connect(storage);
  b.connect(storage);
  const bill = previewBills(b.getSnapshot()).find((entry) => entry.table === 4);
  const draft = {
    ...emptyCashierPaymentDraft,
    cashReceived: "1480",
    amountVerified: true,
    receiptVerified: true,
  };
  b.patchCashier({ ...b.getSnapshot().cashier, drafts: { [bill.id]: draft } });
  a.refresh();
  const pending = settleCashierPreview(
    bill,
    { status: "unpaid" },
    { ...draft, method: "UPI", reference: "FIRST" },
    "pending",
    1480,
  );
  a.patchCashier({ ...a.getSnapshot().cashier, settlements: { [bill.id]: pending.settlement } });
  const stale = settleCashierPreview(bill, { status: "unpaid" }, draft, "recorded", 1480);
  assert.equal(stale.ok, true);
  assert.throws(
    () =>
      b.patchCashier({ ...b.getSnapshot().cashier, settlements: { [bill.id]: stale.settlement } }),
    /another tab|pending payment/,
  );
  assert.deepEqual(b.getSnapshot().cashier.settlements[bill.id], pending.settlement);
  assert.throws(
    () => b.dispatch({ type: "cashier", patch: { settlements: { [bill.id]: stale.settlement } } }),
    /pending payment/,
  );
  b.patchCashier({
    ...b.getSnapshot().cashier,
    settlements: { [bill.id]: { ...pending.settlement, status: "paid" } },
  });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.deepEqual(restored.getSnapshot().cashier.settlements[bill.id], {
    ...pending.settlement,
    status: "paid",
  });
});

test("a verified unpaid reset unlocks a pending bill; stale reset cannot erase a newer payment", () => {
  const storage = browserStorage();
  const a = createRestaurantPreviewStore();
  const b = createRestaurantPreviewStore();
  a.connect(storage);
  b.connect(storage);
  const bill = previewBills(a.getSnapshot()).find((entry) => entry.table === 4);
  const draft = {
    ...emptyCashierPaymentDraft,
    cashReceived: "1480",
    amountVerified: true,
    receiptVerified: true,
  };
  const pending = settleCashierPreview(
    bill,
    { status: "unpaid" },
    draft,
    "pending",
    1480,
  ).settlement;
  a.patchCashier({ ...a.getSnapshot().cashier, settlements: { [bill.id]: pending } });
  b.refresh();
  a.patchCashier({ ...a.getSnapshot().cashier, settlements: { [bill.id]: { status: "unpaid" } } });
  const next = settleCashierPreview(
    bill,
    { status: "unpaid" },
    { ...draft, method: "UPI", reference: "SECOND" },
    "pending",
    1480,
  ).settlement;
  a.patchCashier({ ...a.getSnapshot().cashier, settlements: { [bill.id]: next } });
  assert.throws(
    () =>
      b.patchCashier({
        ...b.getSnapshot().cashier,
        settlements: { [bill.id]: { status: "unpaid" } },
      }),
    /another tab/,
  );
  assert.equal(b.getSnapshot().cashier.settlements[bill.id].payment.reference, "SECOND");
});

test("an unfinished guest checkout survives a lost tab with the original lines, notes and payment", () => {
  const storage = browserStorage();
  const first = createRestaurantPreviewStore();
  first.connect(storage);
  first.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "RECOVER-VISIT" });
  const checkout = pendingCheckout();
  first.dispatch({
    type: "checkoutPending",
    checkoutId: checkout.id,
    visitId: checkout.visitId,
    checkout,
  });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.deepEqual(previewPendingCheckout(restored.getSnapshot(), checkout.visitId), checkout);
  assert.equal(previewPendingCheckout(restored.getSnapshot(), "OTHER-VISIT"), undefined);
  assert.throws(
    () => restored.dispatch({ type: "requestBill", visitId: checkout.visitId }),
    /Finish the payment/,
  );
  restored.dispatch({
    type: "checkoutPayment",
    checkoutId: checkout.id,
    visitId: checkout.visitId,
    paymentStatus: "paid",
  });
  assert.throws(
    () =>
      restored.dispatch({
        type: "resolveAbandonedCheckout",
        checkoutId: checkout.id,
        visitId: checkout.visitId,
        noPaymentReceived: true,
      }),
    /confirmed/,
  );
  const recovered = previewPendingCheckout(restored.getSnapshot(), checkout.visitId);
  const order = { ...recovered, orderId: "RECOVERED", status: "awaiting-staff", submittedAt: 1 };
  restored.dispatch({ type: "order", order });
  restored.dispatch({ type: "order", order });
  assert.equal(previewPendingCheckout(restored.getSnapshot(), checkout.visitId), undefined);
  assert.equal(restored.getSnapshot().pendingCheckouts[checkout.id], undefined);
  assert.equal(
    restored.getSnapshot().orders.filter((entry) => entry.id === order.orderId).length,
    1,
  );
  assert.equal(
    restored.getSnapshot().orders.find((entry) => entry.id === order.orderId).customerOrder.lines[0]
      .instructions,
    "Mild spice",
  );
  assert.doesNotThrow(() => restored.dispatch({ type: "requestBill", visitId: checkout.visitId }));
});

test("cashier can explicitly resolve old checkouts without saved details but cannot clear paid checkouts", () => {
  const initial = applyPreviewCommand(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "RECOVER-VISIT",
  });
  let state = applyPreviewCommand(initial, {
    type: "checkoutPending",
    checkoutId: "legacy",
    visitId: "RECOVER-VISIT",
  });
  const clear = {
    type: "resolveAbandonedCheckout",
    checkoutId: "legacy",
    visitId: "RECOVER-VISIT",
    noPaymentReceived: true,
  };
  assert.throws(() => applyPreviewCommand(state, { ...clear, noPaymentReceived: false }), /verify/);
  assert.throws(
    () =>
      applyPreviewCommand({ ...state, cashier: { ...state.cashier, session: "locked" } }, clear),
    /Unlock/,
  );
  state = applyPreviewCommand(state, clear);
  assert.deepEqual(state.pendingCheckouts, {});
  assert.doesNotThrow(() =>
    applyPreviewCommand(state, { type: "requestBill", visitId: "RECOVER-VISIT" }),
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "order",
        order: {
          ...pendingCheckout("legacy"),
          paymentStatus: "paid",
          orderId: "LATE",
          submittedAt: 1,
          status: "preparing",
        },
      }),
    /canceled/,
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "checkoutPending",
        checkoutId: "legacy",
        visitId: "RECOVER-VISIT",
        checkout: pendingCheckout("legacy"),
      }),
    /canceled/,
  );
});

test("customer service badges renew on Complete, Undo and Complete without renewing on ordinary reads", () => {
  const request = {
    id: "SERVICE",
    optionId: "water",
    label: "Water refill",
    message: "Two glasses",
    sentAt: 1,
  };
  let state = applyPreviewCommand(restaurantPreviewSeed(), {
    type: "request",
    request: {
      ...request,
      visitId: "V-00127",
      table: 7,
      completed: false,
      minutes: 0,
      image: "/images/service/water.png",
    },
  });
  const reads = createActivityReadStore("preview:spice-garden:guest:customer:V-00127", {
    storage: () => null,
    subscribe: () => () => {},
  });
  for (const [revision, completed] of [
    [0, false],
    [1, true],
    [2, false],
    [3, true],
  ]) {
    state = applyPreviewCommand(state, {
      type: "rows",
      field: "requests",
      rows: [{ key: request.id, changes: { revision, completed } }],
    });
    const visit = {
      visitId: "V-00127",
      status: "active",
      billStatus: "idle",
      lastServiceRequest: previewCustomerRequest(state, request),
    };
    const event = customerActivity([], visit).find((entry) => entry.id === `request:${request.id}`);
    assert.equal(visit.lastServiceRequest.completed, completed);
    assert.equal(reads.getSnapshot()?.has(activityToken(event)) ?? false, false);
    reads.markSeen([event]);
    const unchanged = customerActivity([], {
      ...visit,
      lastServiceRequest: previewCustomerRequest(state, request),
    }).find((entry) => entry.id === event.id);
    assert.equal(reads.getSnapshot().has(activityToken(unchanged)), true);
  }
});

test("a waiting counter token revalidates kitchen availability before its first payment", () => {
  const checkout = {
    ...pendingCheckout("waiting-token"),
    method: "counter",
    paymentStatus: "idle",
  };
  let state = applyPreviewCommand(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: checkout.visitId,
  });
  state = applyPreviewCommand(state, { type: "token", checkout, tokenId: "WAITING" });
  const token = state.tokens.find((entry) => entry.id === "WAITING");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  const confirm = {
    type: "cashier",
    patch: { tokenDrafts: { WAITING: draft }, tokenResults: { WAITING: result } },
  };
  const soldOut = applyPreviewCommand(state, {
    type: "availability",
    ids: ["paneer-tikka"],
    available: false,
  });
  const latest = previewCounterTokens(soldOut).find((entry) => entry.id === "WAITING");
  assert.ok(latest.unavailable.includes(checkout.lines[0].name));
  assert.match(completeToken(latest, draft, undefined, "recorded").error, /unavailable/);
  assert.throws(() => applyPreviewCommand(soldOut, confirm), /unavailable/);
  assert.throws(
    () =>
      applyPreviewCommand(applyPreviewCommand(state, { type: "ordering", paused: true }), confirm),
    /paused/,
  );
  const pending = completeToken(token, draft, undefined, "pending").result;
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { tokenDrafts: { WAITING: draft }, tokenResults: { WAITING: pending } },
  });
  state = applyPreviewCommand(state, {
    type: "availability",
    ids: ["paneer-tikka"],
    available: false,
  });
  state = applyPreviewCommand(state, { type: "ordering", paused: true });
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { tokenResults: { WAITING: { ...pending, status: "sent" } } },
  });
  assert.equal(state.orders.filter((order) => order.id === pending.orderId).length, 1);
});
