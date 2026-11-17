import assert from "node:assert/strict";
import test from "node:test";

import { customerMenu } from "../data/static/customer-menu.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { cashierBalance, emptyCashierPaymentDraft, settleCashierPreview } from "./cashier-bills.ts";
import { completeToken, newTokenDraft, tokenBill } from "./cashier-counter-tokens.ts";
import { buildCashierHistory, cashierCollectionTotals } from "./cashier-history.ts";
import { cashierReceiptPreparationLines } from "./cashier-receipts.ts";
import {
  customerPreviewContext,
  finishCustomerPreview,
  initializeCustomerDesignPreview,
} from "./customer-cart.ts";
import { createCheckout } from "./customer-checkout.ts";
import { customerCheckoutAdapter } from "./customer-checkout-adapter.ts";
import { customerVisitAdapter } from "./customer-visit-adapter.ts";
import { billHandoffIssue } from "./floor-bill-handoff.ts";
import { buildManualOrder } from "./floor-manual-order.ts";
import { createRestaurantPreviewStore, restaurantPreview } from "./restaurant-preview.ts";
import {
  applyPreviewCommand,
  customerVisitOrders,
  previewBill,
  previewBills,
} from "./restaurant-preview-model.ts";

function freshVisit() {
  return applyPreviewCommand(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "TEST-VISIT",
  });
}
function checkout(id = "test-checkout") {
  return {
    ...createCheckout(
      customerMenu,
      "spice-garden",
      { "paneer-tikka": 1 },
      {},
      { instructions: "No onion", needsCutlery: false },
    ),
    id,
    visitId: "TEST-VISIT",
    tableNumber: 6,
    tableLabel: "Table 6",
  };
}
function guestOrder(id = "test-checkout", paid = false) {
  return {
    ...checkout(id),
    orderId: `ORDER-${id}`,
    status: "preparing",
    submittedAt: 1,
    method: paid ? "upi" : "later",
    paymentStatus: paid ? "paid" : "idle",
  };
}
function serve(state) {
  return applyPreviewCommand(state, {
    type: "rows",
    field: "orders",
    rows: state.orders
      .filter((order) => order.visitId === "TEST-VISIT")
      .map((order) => ({ key: order.id, changes: { status: "Served" } })),
  });
}

test("one canonical table visit and total is used by floor and cashier", () => {
  const state = restaurantPreviewSeed();
  const table = state.tables.find((entry) => entry.number === 4);
  const bill = previewBills(state).find((entry) => entry.table === 4);
  assert.equal(bill.visit, table.visitId);
  assert.equal(cashierBalance(bill), 1480);
  assert.equal(
    bill.items.reduce((sum, item) => sum + item.amount, bill.charges),
    state.orders
      .filter((order) => order.visitId === table.visitId)
      .reduce((sum, order) => sum + order.total, 0),
  );
  for (const token of state.tokens)
    assert.equal(token.visit, state.tables.find((entry) => entry.number === token.table).visitId);
});

test("Floor handoff names unresolved counter work and links to the responsible Cashier token", () => {
  const state = restaurantPreviewSeed();
  const table = state.tables.find((entry) => entry.number === 7);
  state.orders = state.orders.map((order) =>
    order.visitId === table.visitId ? { ...order, status: "Served" } : order,
  );
  const issue = billHandoffIssue(state, table.visitId);
  assert.match(issue.message, /Counter token A104/);
  assert.equal(issue.href, "/cashier/counter-tokens?token=A104");
  assert.throws(() => applyPreviewCommand(state, { type: "handoff", visitId: table.visitId }), {
    message: issue.message,
  });
  state.cashier.tokenCancellations.A104 = { reason: "Guest canceled", at: 1 };
  assert.equal(billHandoffIssue(state, table.visitId), null);
  const handedOff = applyPreviewCommand(state, { type: "handoff", visitId: table.visitId });
  assert.equal(handedOff.tables.find((entry) => entry.number === 7).bill, "settling");
});

test("Floor handoff directs unfinished checkout and empty visits to Cashier without locking them", () => {
  const state = freshVisit();
  const empty = billHandoffIssue(state, "TEST-VISIT");
  assert.match(empty.message, /no food orders/);
  assert.equal(empty.href, "/cashier/unpaid-visits?visit=bill%3ATEST-VISIT");
  state.pendingCheckouts["unfinished"] = "TEST-VISIT";
  const pending = billHandoffIssue(state, "TEST-VISIT");
  assert.match(pending.message, /checkout is unfinished/);
  assert.equal(pending.href, empty.href);
  assert.throws(() => applyPreviewCommand(state, { type: "handoff", visitId: "TEST-VISIT" }), {
    message: pending.message,
  });
  assert.equal(state.tables.find((entry) => entry.number === 6).bill, "open");
});

test("customer order, service request, floor handoff, cashier settlement and closure share one visit", () => {
  let state = applyPreviewCommand(freshVisit(), { type: "order", order: guestOrder() });
  state = applyPreviewCommand(state, {
    type: "request",
    request: {
      id: "WATER",
      visitId: "TEST-VISIT",
      table: 6,
      label: "Water",
      message: "Two glasses",
      image: "/images/service/water.png",
      minutes: 0,
      completed: false,
    },
  });
  assert.equal(state.orders.find((order) => order.id === "ORDER-test-checkout").status, "New");
  assert.equal(state.requests.find((request) => request.id === "WATER").message, "Two glasses");
  state = applyPreviewCommand(state, { type: "requestBill", visitId: "TEST-VISIT" });
  assert.equal(state.tables.find((entry) => entry.number === 6).bill, "requested");
  assert.throws(
    () => applyPreviewCommand(state, { type: "handoff", visitId: "TEST-VISIT" }),
    /Serve.*outstanding/,
  );
  state = applyPreviewCommand(serve(state), { type: "handoff", visitId: "TEST-VISIT" });
  assert.throws(
    () => applyPreviewCommand(state, { type: "order", order: guestOrder("late") }),
    /locked/,
  );
  const bill = previewBills(state).find((entry) => entry.visit === "TEST-VISIT");
  const payment = settleCashierPreview(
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
  );
  assert.equal(payment.ok, true);
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { settlements: { [bill.id]: payment.settlement } },
  });
  assert.equal(customerVisitOrders(state, "TEST-VISIT", "spice-garden")[0].paymentStatus, "paid");
  assert.equal(
    customerVisitOrders(state, "TEST-VISIT", "spice-garden")[0].settlementMethod,
    "Cash",
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "cashier",
        patch: { settlements: { [bill.id]: { ...payment.settlement, status: "closed" } } },
      }),
    /service requests/i,
  );
  state = applyPreviewCommand(state, {
    type: "rows",
    field: "requests",
    rows: [{ key: "WATER", changes: { completed: true, revision: 1 } }],
  });
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { settlements: { [bill.id]: { ...payment.settlement, status: "closed" } } },
  });
  assert.equal(state.tables.find((entry) => entry.number === 6).visitId, null);
  assert.ok(state.closedVisits["TEST-VISIT"]);
  state = applyPreviewCommand(state, {
    type: "startVisit",
    table: 6,
    guests: 1,
    visitId: "NEW-VISIT",
  });
  assert.deepEqual(customerVisitOrders(state, "NEW-VISIT", "spice-garden"), []);
  assert.equal(state.requests.filter((request) => request.visitId === "NEW-VISIT").length, 0);
});

test("staff and guest orders use identical prices, service fee and tax", () => {
  const state = freshVisit();
  const guest = checkout();
  const table = state.tables.find((entry) => entry.number === 6);
  const manual = buildManualOrder(
    {
      visitId: "TEST-VISIT",
      key: "MANUAL",
      lines: [{ itemId: "paneer-tikka", quantity: 1, note: "" }],
      note: "",
    },
    table,
    customerMenu.items,
    "MANUAL",
  );
  assert.equal(manual.order.total, guest.total);
  assert.equal(guest.total, 366);
  assert.equal(manual.order.customerOrder.taxes, 16);
});

test("cashier owns counter-order creation, edits reprice, retries cannot duplicate it", () => {
  let state = applyPreviewCommand(freshVisit(), {
    type: "token",
    checkout: checkout(),
    tokenId: "A-TEST",
  });
  assert.equal(state.orders.filter((order) => order.visitId === "TEST-VISIT").length, 0);
  assert.throws(
    () => applyPreviewCommand(state, { type: "requestBill", visitId: "TEST-VISIT" }),
    /counter tokens/,
  );
  const token = state.tokens.find((entry) => entry.id === "A-TEST");
  const draft = newTokenDraft(token);
  draft.quantities = [2];
  const edited = tokenBill(token, draft);
  assert.equal(edited.charges, 62);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    method: "Cash",
    cashReceived: "800",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  const command = {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result } },
  };
  state = applyPreviewCommand(state, command);
  state = applyPreviewCommand(state, command);
  const orders = customerVisitOrders(state, "TEST-VISIT", "spice-garden");
  assert.equal(orders.length, 1);
  assert.equal(orders[0].orderId, result.orderId);
  assert.equal(orders[0].total, 702);
  assert.equal(orders[0].lines[0].quantity, 2);
  assert.equal(orders[0].paymentStatus, "paid");
});

test("prepayments reduce the bill balance and a fully paid visit closes without a second payment", () => {
  let state = applyPreviewCommand(freshVisit(), {
    type: "order",
    order: guestOrder("prepaid", true),
  });
  let table = state.tables.find((entry) => entry.number === 6);
  assert.equal(cashierBalance(previewBill(state, table)), 0);
  const receipts = buildCashierHistory([], [], {}, {}, state.orders);
  assert.equal(cashierCollectionTotals(receipts).gross, 16970 + 366);
  state = applyPreviewCommand(serve(state), { type: "handoff", visitId: "TEST-VISIT" });
  assert.equal(state.cashier.settlements["bill:TEST-VISIT"].status, "paid");
  assert.equal(state.cashier.settlements["bill:TEST-VISIT"].payment, undefined);
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { settlements: { "bill:TEST-VISIT": { status: "closed" } } },
  });
  assert.equal(state.tables.find((entry) => entry.number === 6).visitId, null);
  assert.equal(
    cashierCollectionTotals(
      buildCashierHistory(
        previewBills(state),
        state.tokens,
        state.cashier.settlements,
        state.cashier.tokenResults,
        state.orders,
      ),
    ).gross,
    16970 + 366,
  );
});

test("unpaid closure and stale amounts are rejected, and old visits cannot submit requests", () => {
  const state = freshVisit();
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "cashier",
        patch: { settlements: { "bill:TEST-VISIT": { status: "closed" } } },
      }),
    /full payment/,
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "cashier",
        patch: {
          settlements: {
            "bill:TEST-VISIT": {
              status: "paid",
              payment: { id: "P", method: "Cash", reference: "", amount: 1 },
            },
          },
        },
      }),
    /Start settlement/,
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "order",
        order: { ...guestOrder(), visitId: "OLD-VISIT" },
      }),
    /ended/,
  );
});

test("two role stores synchronize without losing independent actions; refresh replays once", () => {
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
  const b = createRestaurantPreviewStore();
  a.connect(storage);
  b.connect(storage);
  a.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "TEST-VISIT" });
  a.dispatch({ type: "order", order: guestOrder("one") });
  b.dispatch({ type: "order", order: guestOrder("two") });
  a.refresh();
  b.refresh();
  assert.equal(customerVisitOrders(a.getSnapshot(), "TEST-VISIT", "spice-garden").length, 2);
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  restored.refresh();
  assert.equal(customerVisitOrders(restored.getSnapshot(), "TEST-VISIT", "spice-garden").length, 2);
  assert.deepEqual(restored.getSnapshot(), b.getSnapshot());
});

test("blocked storage retains a usable in-memory preview", () => {
  const store = createRestaurantPreviewStore();
  store.connect({
    get length() {
      throw new Error("blocked");
    },
    key() {},
    getItem() {},
    setItem() {
      throw new Error("full");
    },
  });
  store.dispatch({ type: "startVisit", table: 6, guests: 1, visitId: "MEMORY" });
  assert.equal(store.getSnapshot().tables.find((entry) => entry.number === 6).visitId, "MEMORY");
});

test("actual guest adapters wait for floor/cashier and reset into an isolated new visit", async () => {
  restaurantPreview.dispatch({ type: "reset" });
  const slug = "adapter-integration-preview";
  initializeCustomerDesignPreview(slug);
  const context = customerPreviewContext(slug);
  const guest = {
    ...checkout("adapter-order"),
    restaurantSlug: slug,
    visitId: context.visitId,
    tableNumber: 7,
    tableLabel: "Table 7",
  };
  const order = await customerCheckoutAdapter.submitOrder(guest);
  assert.ok(restaurantPreview.getSnapshot().orders.some((entry) => entry.id === order.orderId));
  assert.equal((await customerCheckoutAdapter.checkOrder(order)).status, "awaiting-staff");
  assert.equal((await customerCheckoutAdapter.checkOrder(order)).status, "awaiting-staff");
  const request = await customerVisitAdapter.sendServiceRequest({
    restaurantSlug: slug,
    optionId: "water",
    label: "Water refill",
    message: "Two glasses",
  });
  assert.equal(
    restaurantPreview.getSnapshot().requests.find((entry) => entry.id === request.id).visitId,
    context.visitId,
  );
  const counterCheckout = { ...guest, id: "adapter-counter", method: "counter" };
  const created = await customerCheckoutAdapter.createCounterToken(counterCheckout);
  const counter = { ...counterCheckout, ...created };
  assert.equal((await customerCheckoutAdapter.checkCounter(counter)).paymentStatus, "pending");
  await assert.rejects(() => customerCheckoutAdapter.submitOrder(counter), /Wait for cashier/);
  for (const token of restaurantPreview
    .getSnapshot()
    .tokens.filter((entry) => entry.visit === context.visitId)) {
    const draft = newTokenDraft(token);
    draft.payment = {
      ...emptyCashierPaymentDraft,
      cashReceived: "10000",
      amountVerified: true,
      receiptVerified: true,
    };
    const result = completeToken(token, draft, undefined, "recorded").result;
    restaurantPreview.dispatch({
      type: "cashier",
      patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result } },
    });
  }
  assert.equal((await customerCheckoutAdapter.checkCounter(counter)).paymentStatus, "paid");
  const accepted = await customerCheckoutAdapter.submitOrder(counter);
  assert.equal(
    accepted.orderId,
    restaurantPreview.getSnapshot().cashier.tokenResults[counter.counterToken].orderId,
  );
  assert.equal((await customerCheckoutAdapter.submitOrder(counter)).orderId, accepted.orderId);
  const active = restaurantPreview
    .getSnapshot()
    .orders.filter((entry) => entry.visitId === context.visitId);
  restaurantPreview.dispatch({
    type: "rows",
    field: "orders",
    rows: active.map((entry) => ({ key: entry.id, changes: { status: "Served" } })),
  });
  await customerVisitAdapter.requestBill(slug);
  await customerVisitAdapter.checkBill({ status: "active", billStatus: "requested" }, slug);
  assert.equal(
    restaurantPreview.getSnapshot().tables.find((entry) => entry.number === 7).bill,
    "requested",
  );
  restaurantPreview.dispatch({ type: "handoff", visitId: context.visitId });
  const bill = previewBills(restaurantPreview.getSnapshot()).find(
    (entry) => entry.visit === context.visitId,
  );
  const paid = settleCashierPreview(
    bill,
    { status: "unpaid" },
    {
      ...emptyCashierPaymentDraft,
      cashReceived: "10000",
      amountVerified: true,
      receiptVerified: true,
    },
    "recorded",
    cashierBalance(bill),
  );
  restaurantPreview.dispatch({
    type: "cashier",
    patch: { settlements: { [bill.id]: paid.settlement } },
  });
  assert.throws(() => finishCustomerPreview(slug), /Cashier must close/);
  assert.throws(
    () =>
      restaurantPreview.dispatch({
        type: "cashier",
        patch: { settlements: { [bill.id]: { ...paid.settlement, status: "closed" } } },
      }),
    /service requests/i,
  );
  restaurantPreview.dispatch({
    type: "rows",
    field: "requests",
    rows: restaurantPreview
      .getSnapshot()
      .requests.filter((entry) => entry.visitId === context.visitId && !entry.completed)
      .map((entry) => ({
        key: entry.id,
        changes: { completed: true, revision: (entry.revision ?? 0) + 1 },
      })),
  });
  restaurantPreview.dispatch({
    type: "cashier",
    patch: { settlements: { [bill.id]: { ...paid.settlement, status: "closed" } } },
  });
  finishCustomerPreview(slug);
  const next = customerPreviewContext(slug);
  assert.notEqual(next.key, context.key);
  assert.notEqual(next.visitId, context.visitId);
  assert.deepEqual(customerVisitOrders(restaurantPreview.getSnapshot(), next.visitId, slug), []);
  assert.equal(
    restaurantPreview.getSnapshot().requests.filter((entry) => entry.visitId === next.visitId)
      .length,
    0,
  );
});

test("the standalone checkout gallery does not mutate the shared restaurant", async () => {
  const snapshot = restaurantPreview.getSnapshot();
  await customerCheckoutAdapter.submitOrder({
    ...checkout("gallery"),
    restaurantSlug: "checkout-preview",
    method: "later",
  });
  assert.strictEqual(restaurantPreview.getSnapshot(), snapshot);
});

test("unfinished online checkout blocks final billing until its paid order is submitted", () => {
  let state = applyPreviewCommand(freshVisit(), {
    type: "checkoutPending",
    checkoutId: "prepaid",
    visitId: "TEST-VISIT",
  });
  assert.throws(
    () => applyPreviewCommand(state, { type: "requestBill", visitId: "TEST-VISIT" }),
    /Finish the payment/,
  );
  assert.throws(
    () => applyPreviewCommand(state, { type: "handoff", visitId: "TEST-VISIT" }),
    /checkout is unfinished/,
  );
  state = applyPreviewCommand(state, { type: "order", order: guestOrder("prepaid", true) });
  assert.equal(state.pendingCheckouts.prepaid, undefined);
  state = applyPreviewCommand(serve(state), { type: "handoff", visitId: "TEST-VISIT" });
  assert.equal(state.cashier.settlements["bill:TEST-VISIT"].status, "paid");
});

test("bill activity revisions reflect content changes, not elapsed time or rerenders", () => {
  const state = freshVisit();
  const table = state.tables.find((entry) => entry.number === 6);
  const first = previewBill(state, table).revision;
  assert.equal(
    previewBill(state, { ...table, minutes: 999, billRequestedMinutes: 55 }).revision,
    first,
  );
  let updated = applyPreviewCommand(state, { type: "order", order: guestOrder() });
  assert.equal(previewBill(updated, table).revision, first);
  updated = applyPreviewCommand(updated, {
    type: "kitchenTicket",
    id: "ORDER-test-checkout",
    status: "accepted",
  });
  assert.notEqual(previewBill(updated, table).revision, first);
  assert.equal(previewBill(updated, table).revision, previewBill(updated, table).revision);
});

test("uncertain counter retry clears its prior result and refresh retains one final receipt", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const store = createRestaurantPreviewStore();
  store.connect(storage);
  store.dispatch({ type: "startVisit", table: 6, guests: 1, visitId: "TEST-VISIT" });
  store.dispatch({ type: "token", checkout: checkout(), tokenId: "RETRY" });
  const token = store.getSnapshot().tokens.find((entry) => entry.id === "RETRY");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  const pending = completeToken(token, draft, undefined, "pending").result;
  store.patchCashier({
    ...store.getSnapshot().cashier,
    tokenDrafts: { RETRY: draft },
    tokenResults: { RETRY: pending },
  });
  assert.equal(customerVisitOrders(store.getSnapshot(), "TEST-VISIT", "spice-garden").length, 0);
  store.patchCashier({ ...store.getSnapshot().cashier, tokenResults: {} });
  assert.equal(store.getSnapshot().cashier.tokenResults.RETRY, undefined);
  const sent = completeToken(token, draft, undefined, "recorded").result;
  store.patchCashier({ ...store.getSnapshot().cashier, tokenResults: { RETRY: sent } });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  const state = restored.getSnapshot();
  assert.equal(customerVisitOrders(state, "TEST-VISIT", "spice-garden").length, 1);
  assert.equal(
    buildCashierHistory(
      previewBills(state),
      state.tokens,
      state.cashier.settlements,
      state.cashier.tokenResults,
      state.orders,
    ).filter((receipt) => receipt.id === "PREVIEW-PAY-RETRY").length,
    1,
  );
});

test("counter orders preserve guest and item notes after cashier edits and refresh", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const store = createRestaurantPreviewStore();
  store.connect(storage);
  store.dispatch({ type: "startVisit", table: 6, guests: 1, visitId: "TEST-VISIT" });
  const guest = checkout("notes");
  guest.lines[0].instructions = "Mild spice";
  store.dispatch({ type: "token", checkout: guest, tokenId: "NOTES" });
  const token = store.getSnapshot().tokens.find((row) => row.id === "NOTES");
  const draft = newTokenDraft(token);
  assert.equal(draft.note, "No onion");
  assert.equal(token.items[0].instructions, "Mild spice");
  draft.note += "; sauce on the side";
  draft.quantities = [2];
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "800",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  store.patchCashier({
    ...store.getSnapshot().cashier,
    tokenDrafts: { NOTES: draft },
    tokenResults: { NOTES: result },
  });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  const order = customerVisitOrders(restored.getSnapshot(), "TEST-VISIT", "spice-garden")[0];
  assert.equal(order.instructions, "No onion; sauce on the side");
  assert.equal(order.lines[0].instructions, "Mild spice");
  assert.equal(order.lines[0].quantity, 2);
  assert.match(
    restored.getSnapshot().orders.find((row) => row.id === order.orderId).note,
    /Mild spice/,
  );
  const snapshot = restored.getSnapshot();
  const receipt = buildCashierHistory(
    [],
    snapshot.tokens,
    {},
    snapshot.cashier.tokenResults,
    snapshot.orders,
  ).find((row) => row.resourceId === "NOTES");
  const receiptNotes = cashierReceiptPreparationLines(receipt, true);
  assert.match(receiptNotes.join("\n"), /No onion; sauce on the side/);
  assert.match(receiptNotes.join("\n"), /Charred paneer tikka: Mild spice/);
  assert.deepEqual(cashierReceiptPreparationLines(receipt, false), []);
  const handedOff = applyPreviewCommand(serve(snapshot), {
    type: "handoff",
    visitId: "TEST-VISIT",
  });
  const bill = previewBills(handedOff).find((row) => row.visit === "TEST-VISIT");
  assert.deepEqual(cashierReceiptPreparationLines(bill, true), receiptNotes);
});

test("bill and online receipt notes keep order and visit boundaries", () => {
  const order = guestOrder("receipt-notes", true);
  order.lines[0].instructions = "Mild spice";
  let state = applyPreviewCommand(freshVisit(), { type: "order", order });
  const other = guestOrder("other-notes", true);
  other.instructions = "Sauce separately";
  state = applyPreviewCommand(state, { type: "order", order: other });
  for (const id of [order.orderId, other.orderId])
    state = applyPreviewCommand(state, { type: "kitchenTicket", id, status: "accepted" });
  const table = state.tables.find((row) => row.visitId === "TEST-VISIT");
  table.note = "Internal table context";
  const bill = previewBill(state, table);
  assert.equal(bill.items[0].instructions, "Mild spice");
  const receipts = buildCashierHistory([], [], {}, {}, state.orders);
  const first = receipts.find((row) => row.id === "PREVIEW-UPI-receipt-notes");
  assert.deepEqual(first.preparationNotes, [
    "Order #ORDER-receipt-notes: No onion",
    "Order #ORDER-receipt-notes · Charred paneer tikka: Mild spice",
  ]);
  assert.deepEqual(bill.preparationNotes, [
    ...first.preparationNotes,
    "Order #ORDER-other-notes: Sauce separately",
  ]);
  assert.doesNotMatch(
    cashierReceiptPreparationLines(bill, true).join("\n"),
    /Internal table context/,
  );
  assert.equal(previewBill(state, { visitId: "OTHER-VISIT" }).preparationNotes.length, 0);
});

test("canceling an unpaid unavailable token unblocks the bill without a payment or order", () => {
  let state = applyPreviewCommand(freshVisit(), { type: "order", order: guestOrder() });
  state = applyPreviewCommand(serve(state), {
    type: "token",
    checkout: checkout("abandoned"),
    tokenId: "CANCEL",
  });
  state.tokens.find((token) => token.id === "CANCEL").unavailable = ["Paneer tikka"];
  assert.throws(
    () => applyPreviewCommand(state, { type: "requestBill", visitId: "TEST-VISIT" }),
    /counter tokens/,
  );
  assert.throws(
    () => applyPreviewCommand(state, { type: "cancelToken", tokenId: "CANCEL", reason: " " }),
    /reason/,
  );
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "cancelToken",
        tokenId: "CANCEL",
        reason: "x".repeat(181),
      }),
    /reason/,
  );
  const canceled = applyPreviewCommand(state, {
    type: "cancelToken",
    tokenId: "CANCEL",
    reason: " Guest declined unavailable item ",
  });
  assert.equal(
    canceled.cashier.tokenCancellations.CANCEL.reason,
    "Guest declined unavailable item",
  );
  assert.equal(canceled.cashier.revisions.CANCEL, 1);
  assert.strictEqual(
    applyPreviewCommand(canceled, { type: "cancelToken", tokenId: "CANCEL", reason: "retry" }),
    canceled,
  );
  assert.equal(canceled.orders.length, state.orders.length);
  assert.deepEqual(canceled.cashier.tokenResults, state.cashier.tokenResults);
  assert.equal(
    buildCashierHistory([], canceled.tokens, {}, canceled.cashier.tokenResults).some(
      (row) => row.resourceId === "CANCEL",
    ),
    false,
  );
  const requested = applyPreviewCommand(canceled, { type: "requestBill", visitId: "TEST-VISIT" });
  const handedOff = applyPreviewCommand(requested, { type: "handoff", visitId: "TEST-VISIT" });
  assert.equal(handedOff.tables.find((table) => table.number === 6).bill, "settling");
  assert.equal(
    cashierBalance(previewBills(handedOff).find((bill) => bill.visit === "TEST-VISIT")),
    366,
  );
  const token = state.tokens.find((row) => row.id === "CANCEL");
  const draft = newTokenDraft({ ...token, unavailable: [] });
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken({ ...token, unavailable: [] }, draft, undefined, "recorded").result;
  assert.throws(
    () =>
      applyPreviewCommand(canceled, {
        type: "cashier",
        patch: { tokenDrafts: { CANCEL: draft }, tokenResults: { CANCEL: result } },
      }),
    /canceled/,
  );
});

test("pending and paid tokens cannot be canceled, including a stale cancellation", () => {
  const state = applyPreviewCommand(freshVisit(), {
    type: "token",
    checkout: checkout(),
    tokenId: "PROTECTED",
  });
  const token = state.tokens.find((row) => row.id === "PROTECTED");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  for (const outcome of ["pending", "recorded"]) {
    const result = completeToken(token, draft, undefined, outcome).result;
    const next = applyPreviewCommand(state, {
      type: "cashier",
      patch: { tokenDrafts: { PROTECTED: draft }, tokenResults: { PROTECTED: result } },
    });
    assert.throws(
      () =>
        applyPreviewCommand(next, {
          type: "cancelToken",
          tokenId: "PROTECTED",
          reason: "Guest left",
        }),
      /payment first/,
    );
    if (outcome === "pending") {
      const resolved = applyPreviewCommand(next, {
        type: "cashier",
        patch: { tokenResults: { PROTECTED: null } },
      });
      assert.ok(
        applyPreviewCommand(resolved, {
          type: "cancelToken",
          tokenId: "PROTECTED",
          reason: "No payment received",
        }).cashier.tokenCancellations.PROTECTED,
      );
    }
  }
  const locked = applyPreviewCommand(state, { type: "cashier", patch: { session: "locked" } });
  assert.throws(
    () =>
      applyPreviewCommand(locked, {
        type: "cancelToken",
        tokenId: "PROTECTED",
        reason: "Guest left",
      }),
    /Unlock/,
  );
});

test("token cancellation survives refresh and reaches the guest without reusing the token", async () => {
  restaurantPreview.dispatch({ type: "reset" });
  const context = customerPreviewContext("spice-garden");
  const guest = {
    ...checkout("cancel-adapter"),
    visitId: context.visitId,
    tableNumber: 7,
    tableLabel: "Table 7",
    method: "counter",
  };
  const counter = { ...guest, ...(await customerCheckoutAdapter.createCounterToken(guest)) };
  restaurantPreview.dispatch({
    type: "cancelToken",
    tokenId: counter.counterToken,
    reason: "Guest changed their mind",
  });
  assert.equal((await customerCheckoutAdapter.checkCounter(counter)).paymentStatus, "canceled");
  await assert.rejects(() => customerCheckoutAdapter.createCounterToken(counter), /canceled/);
  const replacement = await customerCheckoutAdapter.createCounterToken({
    ...guest,
    id: "new-request",
  });
  assert.notEqual(replacement.counterToken, counter.counterToken);

  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const store = createRestaurantPreviewStore();
  store.connect(storage);
  store.dispatch({ type: "cancelToken", tokenId: "A105", reason: "Item unavailable" });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.deepEqual(restored.getSnapshot().cashier.tokenCancellations.A105, {
    reason: "Item unavailable",
  });
  assert.equal(restored.getSnapshot().cashier.revisions.A105, 1);
  assert.equal(restored.getSnapshot().cashier.tokenResults.A105, undefined);
});

test("a stale second cashier cannot replace a paid or pending token's draft or payment", () => {
  for (const outcome of ["recorded", "pending"]) {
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
    const b = createRestaurantPreviewStore();
    a.connect(storage);
    b.connect(storage);
    const token = a.getSnapshot().tokens.find((row) => row.id === "A104");
    const first = newTokenDraft(token);
    first.note = "No onion";
    first.payment = {
      ...emptyCashierPaymentDraft,
      cashReceived: "5000",
      amountVerified: true,
      receiptVerified: true,
    };
    const second = {
      ...first,
      quantities: first.quantities.map((quantity) => quantity * 2),
      note: "Mild spice",
      payment: { ...first.payment, method: "UPI", reference: "SECOND-PAYMENT" },
    };
    const firstResult = completeToken(token, first, undefined, outcome).result;
    const secondResult = completeToken(token, second, undefined, "recorded").result;
    const staleB = b.getSnapshot().cashier;
    a.patchCashier({
      ...a.getSnapshot().cashier,
      tokenDrafts: { A104: first },
      tokenResults: { A104: firstResult },
    });
    const eventCount = values.size;
    assert.throws(
      () =>
        b.patchCashier({
          ...staleB,
          lastPaymentMethod: "UPI",
          tokenDrafts: { A104: second },
          tokenResults: { A104: secondResult },
        }),
      /locked|already|existing payment/,
    );
    assert.equal(values.size, eventCount);
    assert.throws(
      () => b.patchCashier({ ...b.getSnapshot().cashier, tokenDrafts: { A104: second } }),
      /locked|already/,
    );
    // Payment-only changes/deletion must not bypass the item lock.
    assert.throws(
      () => b.patchCashier({ ...b.getSnapshot().cashier, tokenResults: { A104: secondResult } }),
      /locked|already|existing payment/,
    );
    if (outcome === "recorded")
      assert.throws(
        () => b.patchCashier({ ...b.getSnapshot().cashier, tokenResults: {} }),
        /locked|already/,
      );
    const restored = createRestaurantPreviewStore();
    restored.connect(storage);
    const state = restored.getSnapshot();
    assert.deepEqual(state.cashier.tokenDrafts.A104, first);
    assert.deepEqual(state.cashier.tokenResults.A104, firstResult);
    assert.equal(state.cashier.lastPaymentMethod, "Cash");
    const displayed = tokenBill(token, state.cashier.tokenDrafts.A104);
    assert.equal(
      displayed.items.reduce((sum, item) => sum + item.amount, displayed.charges),
      firstResult.amount,
    );
    const orders = state.orders.filter((row) => row.id === firstResult.orderId);
    assert.equal(orders.length, outcome === "recorded" ? 1 : 0);
    if (orders[0]) {
      assert.deepEqual(
        orders[0].customerOrder.lines.map((line) => line.quantity),
        first.quantities,
      );
      assert.equal(orders[0].customerOrder.instructions, first.note);
    }
  }
});

test("locked pending tokens still support confirmation or a verified reset before retry", () => {
  const initial = applyPreviewCommand(freshVisit(), {
    type: "token",
    checkout: checkout(),
    tokenId: "LOCKED",
  });
  const token = initial.tokens.find((row) => row.id === "LOCKED");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "1000",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "pending").result;
  const pending = applyPreviewCommand(initial, {
    type: "cashier",
    patch: { tokenDrafts: { LOCKED: draft }, tokenResults: { LOCKED: result } },
  });
  const confirmed = applyPreviewCommand(pending, {
    type: "cashier",
    patch: { tokenResults: { LOCKED: { ...result, status: "sent" } } },
  });
  assert.equal(confirmed.orders.filter((row) => row.id === result.orderId).length, 1);
  assert.deepEqual(confirmed.cashier.tokenDrafts.LOCKED, draft);
  const resetDraft = {
    ...draft,
    payment: { ...draft.payment, amountVerified: false, receiptVerified: false },
  };
  assert.throws(
    () =>
      applyPreviewCommand(pending, {
        type: "cashier",
        patch: {
          tokenResults: { LOCKED: null },
          tokenDrafts: { LOCKED: { ...resetDraft, note: "Changed while resolving" } },
        },
      }),
    /locked|already/,
  );
  const cleared = applyPreviewCommand(pending, {
    type: "cashier",
    patch: { tokenResults: { LOCKED: null }, tokenDrafts: { LOCKED: resetDraft } },
  });
  assert.equal(cleared.cashier.tokenResults.LOCKED, undefined);
  assert.equal(cleared.cashier.tokenDrafts.LOCKED.payment.receiptVerified, false);
  const retry = { ...draft, quantities: [2], note: "Guest confirmed revised items" };
  const paid = completeToken(token, retry, undefined, "recorded").result;
  const retried = applyPreviewCommand(cleared, {
    type: "cashier",
    patch: { tokenDrafts: { LOCKED: retry }, tokenResults: { LOCKED: paid } },
  });
  assert.equal(retried.orders.find((row) => row.id === paid.orderId).total, 702);
  assert.deepEqual(retried.cashier.tokenDrafts.LOCKED, retry);
});
