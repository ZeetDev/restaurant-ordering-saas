import assert from "node:assert/strict";
import test from "node:test";

import {
  activityToken,
  createActivityReadStore,
} from "../../../packages/ui/src/lib/activity-store.ts";
import { customerMenu } from "../data/static/customer-menu.ts";
import { floorStaffMenu } from "../data/static/floor-staff-menu.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { emptyCashierPaymentDraft } from "./cashier-bills.ts";
import { completeToken, newTokenDraft } from "./cashier-counter-tokens.ts";
import { createCheckout } from "./customer-checkout.ts";
import { buildManualOrder } from "./floor-manual-order.ts";
import { kitchenMenuActivity } from "./kitchen-menu.ts";
import { visibleKitchenTickets } from "./kitchen-queue.ts";
import {
  initialRestaurantMenu,
  previewCustomerMenu,
  previewKitchenTickets,
  sharedKitchenCategories,
} from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import {
  applyPreviewCommand as apply,
  customerVisitOrders,
  previewBill,
} from "./restaurant-preview-model.ts";

const visitId = "KITCHEN-SYNC-VISIT";
const startVisit = { type: "startVisit", table: 6, guests: 2, visitId };
const table = (state) => state.tables.find((entry) => entry.visitId === visitId);
const fresh = () => apply(restaurantPreviewSeed(), startVisit);
function checkout(id = "guest") {
  return {
    ...createCheckout(
      customerMenu,
      "spice-garden",
      { "paneer-tikka": 1 },
      {
        "paneer-tikka": "Mild spice",
      },
      { instructions: "No onion", needsCutlery: false },
    ),
    id,
    visitId,
    tableNumber: 6,
    tableLabel: "Table 6",
  };
}
function guestOrder(id = "guest", paid = false) {
  return {
    ...checkout(id),
    orderId: `ORDER-${id}`,
    status: "awaiting-staff",
    submittedAt: 1,
    method: paid ? "upi" : "later",
    paymentStatus: paid ? "paid" : "idle",
  };
}
const ticket = (state, id = "ORDER-guest") =>
  previewKitchenTickets(state).find((entry) => entry.id === id);
function sharedStorage() {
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

test("guest acceptance, kitchen preparation, delivery, and bill inclusion share one order", () => {
  let state = apply(fresh(), { type: "order", order: guestOrder() });
  assert.equal(ticket(state).status, "new");
  assert.equal(customerVisitOrders(state, visitId, "spice-garden")[0].status, "awaiting-staff");
  assert.equal(previewBill(state, table(state)).orders, 0);
  assert.equal(ticket(state).items[0].note, "Mild spice");
  assert.equal(ticket(state).note, "No onion");

  for (const status of ["accepted", "preparing", "ready"]) {
    state = apply(state, { type: "kitchenTicket", id: "ORDER-guest", status });
    assert.equal(ticket(state).status, status);
    assert.equal(customerVisitOrders(state, visitId, "spice-garden")[0].status, status);
    assert.equal(
      state.orders.find((entry) => entry.id === "ORDER-guest").status.toLowerCase(),
      status,
    );
    const bill = previewBill(state, table(state));
    assert.equal(bill.orders, 1);
    assert.equal(
      bill.items.reduce((sum, item) => sum + item.amount, bill.charges),
      366,
    );
  }
  state = apply(state, { type: "delivery", id: "ORDER-guest", from: "Ready", at: 10 });
  assert.equal(ticket(state).status, "picked-up");
  assert.equal(customerVisitOrders(state, visitId, "spice-garden")[0].status, "picked-up");
  assert.ok(
    !visibleKitchenTickets(previewKitchenTickets(state), "all", "all", "oldest").some(
      (entry) => entry.id === "ORDER-guest",
    ),
  );
  assert.throws(
    () => apply(state, { type: "delivery", id: "ORDER-guest", from: "Ready", at: 11 }),
    /changed/,
  );
  state = apply(state, { type: "delivery", id: "ORDER-guest", from: "Picked up", at: 12 });
  assert.equal(ticket(state).status, "served");
  assert.equal(customerVisitOrders(state, visitId, "spice-garden")[0].status, "served");

  state = apply(state, { type: "order", order: guestOrder("declined") });
  state = apply(state, {
    type: "kitchenTicket",
    id: "ORDER-declined",
    status: "rejected",
    reason: "Unavailable",
  });
  const rejected = customerVisitOrders(state, visitId, "spice-garden").find(
    (entry) => entry.orderId === "ORDER-declined",
  );
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.rejectionReason, "Unavailable");
  assert.equal(previewBill(state, table(state)).orders, 1);
});

test("floor manual orders and cashier-confirmed tokens enter kitchen Accepted exactly once", () => {
  let state = fresh();
  const manual = buildManualOrder(
    {
      visitId,
      key: "manual",
      lines: [{ itemId: "paneer-tikka", quantity: 1, note: "Mild" }],
      note: "No onion",
    },
    table(state),
    previewCustomerMenu(state).items,
    "MANUAL",
  );
  assert.equal(manual.ok, true);
  state = apply(state, { type: "order", order: manual.order.customerOrder });
  assert.equal(ticket(state, "MANUAL").status, "accepted");
  assert.equal(ticket(state, "MANUAL").source, "Floor staff");

  state = apply(state, { type: "token", checkout: checkout("counter"), tokenId: "COUNTER" });
  assert.equal(state.orders.filter((entry) => entry.visitId === visitId).length, 1);
  const token = state.tokens.find((entry) => entry.id === "COUNTER");
  const draft = newTokenDraft(token);
  draft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded").result;
  const command = {
    type: "cashier",
    patch: { tokenDrafts: { COUNTER: draft }, tokenResults: { COUNTER: result } },
  };
  state = apply(apply(state, command), command);
  assert.equal(state.orders.filter((entry) => entry.id === result.orderId).length, 1);
  assert.equal(ticket(state, result.orderId).status, "accepted");
  assert.equal(ticket(state, result.orderId).source, "Cashier");
  assert.equal(
    customerVisitOrders(state, visitId, "spice-garden").find(
      (entry) => entry.orderId === result.orderId,
    ).paymentStatus,
    "paid",
  );
  assert.equal(previewBill(state, table(state)).previousPaid, 366);
});

test("one catalog drives availability and reset revisions preserve unread changes", () => {
  const original = fresh();
  assert.deepEqual(original.menu, initialRestaurantMenu());
  assert.deepEqual(
    original.menu.items.map(({ id, name, price, available }) => ({ id, name, price, available })),
    floorStaffMenu.map(({ id, name, price, available }) => ({ id, name, price, available })),
  );
  assert.ok(
    original.menu.items.every((item) =>
      sharedKitchenCategories.some((category) => category.value === item.category),
    ),
  );
  const reads = createActivityReadStore("preview:kitchen:shared-menu", {
    storage: () => null,
    subscribe: () => () => {},
  });
  let state = original;
  reads.markSeen(kitchenMenuActivity(state.menu.items));
  let previousSequence = 0;
  for (let cycle = 0; cycle < 3; cycle++) {
    state = apply(state, { type: "availability", ids: ["paneer-tikka"], available: false });
    const event = kitchenMenuActivity(state.menu.items).find(
      (entry) => entry.id === "menu:paneer-tikka",
    );
    assert.equal(reads.getSnapshot().has(activityToken(event)), false);
    reads.markSeen([event]);
    assert.equal(
      previewCustomerMenu(state).items.find((item) => item.id === "paneer-tikka").available,
      false,
    );
    assert.ok(state.menu.sequence > previousSequence);
    previousSequence = state.menu.sequence;
    for (const command of [
      { type: "order", order: guestOrder() },
      { type: "token", checkout: checkout(), tokenId: "SOLD-OUT" },
      { type: "checkoutPending", checkoutId: "PAYMENT", visitId, checkout: checkout("PAYMENT") },
    ])
      assert.throws(() => apply(state, command), /sold out|price changed/);
    state = apply(state, { type: "resetMenu" });
    const restored = kitchenMenuActivity(state.menu.items).find((entry) => entry.id === event.id);
    assert.ok(Number(restored.revision) > Number(event.revision));
    assert.equal(reads.getSnapshot().has(activityToken(restored)), false);
    reads.markSeen([restored]);
    assert.equal(state.menu.sequence, previousSequence);
    assert.equal(
      previewCustomerMenu(state).items.find((item) => item.id === "paneer-tikka").available,
      true,
    );
    assert.deepEqual(apply(state, { type: "resetMenu" }).menu, state.menu);
  }
  assert.equal(original.menu.items.find((item) => item.id === "paneer-tikka").revision, 1);
});

test("pause blocks new submissions while preserving kitchen work, service, and started payments", () => {
  let state = apply(fresh(), { type: "order", order: guestOrder() });
  const pending = checkout("started-payment");
  state = apply(state, {
    type: "checkoutPending",
    checkoutId: pending.id,
    visitId,
    checkout: pending,
  });
  state = apply(state, { type: "ordering", paused: true });
  for (const command of [
    { type: "order", order: guestOrder("late") },
    { type: "token", checkout: checkout("late-token"), tokenId: "PAUSED" },
    {
      type: "checkoutPending",
      checkoutId: "late-payment",
      visitId,
      checkout: checkout("late-payment"),
    },
  ])
    assert.throws(() => apply(state, command), /paused/);
  const revision = state.orderingRevision;
  assert.equal(apply(state, { type: "ordering", paused: true }).orderingRevision, revision);
  for (const status of ["accepted", "preparing", "ready"])
    state = apply(state, { type: "kitchenTicket", id: "ORDER-guest", status });
  state = apply(state, {
    type: "request",
    request: {
      id: "WATER",
      visitId,
      table: 6,
      label: "Water",
      image: "/images/service/water.png",
      message: "Two glasses",
      minutes: 0,
      completed: false,
    },
  });
  assert.equal(state.requests.find((entry) => entry.id === "WATER").completed, false);
  assert.equal(ticket(state).status, "ready");
  state = apply(state, { type: "availability", ids: ["paneer-tikka"], available: false });
  state = apply(state, {
    type: "checkoutPayment",
    checkoutId: pending.id,
    visitId,
    paymentStatus: "paid",
  });
  state = apply(state, { type: "order", order: guestOrder(pending.id, true) });
  assert.equal(state.pendingCheckouts[pending.id], undefined);
  assert.equal(ticket(state, `ORDER-${pending.id}`).payment, "Paid");
});

test("shared replay restores kitchen changes and excludes closed-visit tickets and stale delivery", () => {
  const storage = sharedStorage();
  const first = createRestaurantPreviewStore();
  const second = createRestaurantPreviewStore();
  first.connect(storage);
  second.connect(storage);
  first.dispatch(startVisit);
  first.dispatch({ type: "order", order: guestOrder("prepaid", true) });
  for (const status of ["accepted", "preparing", "ready"])
    first.dispatch({ type: "kitchenTicket", id: "ORDER-prepaid", status });
  first.dispatch({ type: "ordering", paused: true });
  first.dispatch({ type: "availability", ids: ["paneer-tikka"], available: false });
  second.refresh();
  assert.deepEqual(second.getSnapshot(), first.getSnapshot());
  assert.equal(ticket(second.getSnapshot(), "ORDER-prepaid").status, "ready");
  assert.equal(second.getSnapshot().orderingPaused, true);
  assert.equal(
    previewCustomerMenu(second.getSnapshot()).items.find((item) => item.id === "paneer-tikka")
      .available,
    false,
  );
  second.dispatch({ type: "delivery", id: "ORDER-prepaid", from: "Ready", at: 20 });
  first.dispatch({ type: "delivery", id: "ORDER-prepaid", from: "Picked up", at: 21 });
  first.dispatch({ type: "handoff", visitId });
  const bill = previewBill(first.getSnapshot(), table(first.getSnapshot()));
  assert.equal(first.getSnapshot().cashier.settlements[bill.id].status, "paid");
  assert.throws(
    () =>
      second.patchCashier({
        ...second.getSnapshot().cashier,
        settlements: { [bill.id]: { status: "closed" } },
      }),
    /changed in another tab/,
  );
  second.refresh();
  second.patchCashier({
    ...second.getSnapshot().cashier,
    settlements: { [bill.id]: { status: "closed" } },
  });
  const restored = createRestaurantPreviewStore();
  restored.connect(storage);
  assert.equal(restored.getSnapshot().tables.find((entry) => entry.number === 6).visitId, null);
  assert.ok(
    !previewKitchenTickets(restored.getSnapshot()).some((entry) => entry.visitId === visitId),
  );
  assert.throws(
    () => restored.dispatch({ type: "delivery", id: "ORDER-prepaid", from: "Ready", at: 30 }),
    /changed/,
  );
  assert.throws(
    () => restored.dispatch({ type: "kitchenTicket", id: "ORDER-prepaid", status: "ready" }),
    /active table visit/,
  );
});
