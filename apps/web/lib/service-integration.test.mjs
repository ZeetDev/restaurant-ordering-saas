import assert from "node:assert/strict";
import test from "node:test";

import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { floorStaffActivity } from "./floor-staff-activity.ts";
import { kitchenMenuActivity } from "./kitchen-menu.ts";
import { previewCounterTokens, previewKitchenTickets } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand, previewBills } from "./restaurant-preview-model.ts";
import { serviceActivity } from "./service-activity.ts";
import { serviceOperationHref } from "./service-navigation.ts";
import { serviceAccess } from "./service-workspace.ts";
import { createServiceWorkspaceStore } from "./service-workspace-store.ts";

function byId(events) {
  return Object.fromEntries(events.map((event) => [event.id, event.revision]));
}
const roleMember = (state, role) => state.staff.find((row) => row.role === role && row.active);

function journalStorage() {
  const records = new Map();
  return {
    records,
    get length() {
      return records.size;
    },
    key: (index) => [...records.keys()][index] ?? null,
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

test("combined activity names the same active orders, visits, menu items, bills and tokens as role panels", () => {
  const state = restaurantPreviewSeed();
  const events = serviceActivity(state, roleMember(state, "owner"));
  const ids = events.map((event) => event.id);
  assert.equal(new Set(ids).size, ids.length);
  const activeVisit = (id) => state.tables.some((table) => table.visitId && table.visitId === id);
  const floor = floorStaffActivity(
    state.tables,
    state.orders.filter((row) => activeVisit(row.visitId)),
    state.requests.filter((row) => activeVisit(row.visitId)),
  );
  for (const event of floor)
    assert.equal(events.find((row) => row.id === event.id)?.revision, event.revision);
  for (const event of kitchenMenuActivity(state.menu.items))
    assert.equal(events.find((row) => row.id === event.id)?.revision, event.revision);
  for (const ticket of previewKitchenTickets(state)) assert.ok(ids.includes(`order:${ticket.id}`));
  for (const bill of previewBills(state)) assert.ok(ids.includes(bill.id));
  for (const token of previewCounterTokens(state)) assert.ok(ids.includes(token.id));
});

test("activity includes only assigned work while keeping order status readable to each operator", () => {
  const state = restaurantPreviewSeed();
  const floor = roleMember(state, "floor");
  const kitchen = roleMember(state, "kitchen");
  const cashier = roleMember(state, "cashier");
  const requestIds = state.requests.map((row) => `request:${row.id}`);
  const menuIds = state.menu.items.map((row) => `menu:${row.id}`);
  const billIds = previewBills(state).map((row) => row.id);
  const eventIds = (member) => serviceActivity(state, member).map((event) => event.id);
  const floorIds = eventIds(floor);
  assert.ok(requestIds.some((id) => floorIds.includes(id)));
  assert.ok(menuIds.every((id) => !floorIds.includes(id)));
  assert.ok(billIds.every((id) => !floorIds.includes(id)));
  const kitchenIds = eventIds(kitchen);
  assert.ok(menuIds.every((id) => kitchenIds.includes(id)));
  assert.ok(requestIds.every((id) => !kitchenIds.includes(id)));
  assert.ok(billIds.every((id) => !kitchenIds.includes(id)));
  const cashierIds = eventIds(cashier);
  assert.ok(billIds.every((id) => cashierIds.includes(id)));
  assert.ok(requestIds.every((id) => !cashierIds.includes(id)));
  assert.ok(menuIds.every((id) => !cashierIds.includes(id)));
  for (const ids of [floorIds, kitchenIds, cashierIds])
    assert.ok(state.orders.some((row) => ids.includes(`order:${row.id}`)));
  const mixed = { ...floor, responsibilities: ["floor", "cashier"] };
  assert.ok(billIds.every((id) => eventIds(mixed).includes(id)));
  assert.ok(menuIds.every((id) => !eventIds(mixed).includes(id)));
  for (const member of [
    { ...mixed, active: false },
    { ...mixed, accessReady: false },
  ])
    assert.deepEqual(serviceActivity(state, member), []);
});

test("elapsed clocks and workspace switching never fabricate a new activity revision", () => {
  const state = restaurantPreviewSeed();
  const owner = roleMember(state, "owner");
  const initial = byId(serviceActivity(state, owner));
  const later = {
    ...state,
    tables: state.tables.map((row) => ({
      ...row,
      minutes: row.minutes + 60,
      billRequestedMinutes: 90,
    })),
    orders: state.orders.map((row) => ({ ...row, readyMinutes: row.readyMinutes + 60 })),
    requests: state.requests.map((row) => ({ ...row, minutes: row.minutes + 60 })),
    tokens: state.tokens.map((row) => ({ ...row, minutes: row.minutes + 60 })),
  };
  assert.deepEqual(byId(serviceActivity(later, owner)), initial);
  const preferences = createServiceWorkspaceStore("preview:service-integration:owner", "dedicated");
  preferences.connect();
  for (const view of ["combined", "dedicated", "combined"]) {
    preferences.setView(view);
    assert.deepEqual(byId(serviceActivity(state, owner)), initial);
  }
});

test("shared preparation, serving, request completion and menu changes renew their own saved records", () => {
  const state = restaurantPreviewSeed();
  const owner = roleMember(state, "owner");
  const before = byId(serviceActivity(state, owner));
  const preparing = state.orders.find((row) => row.status === "Preparing");
  const ready = state.orders.find((row) => row.status === "Ready");
  const request = state.requests.find((row) => !row.completed);
  const item = state.menu.items.find((row) => row.available);
  let next = applyPreviewCommand(state, {
    type: "kitchenTicket",
    id: preparing.id,
    status: "ready",
  });
  next = applyPreviewCommand(next, { type: "delivery", id: ready.id, from: "Ready", at: 123 });
  next = applyPreviewCommand(next, {
    type: "rows",
    field: "requests",
    rows: [
      { key: request.id, changes: { completed: true, revision: (request.revision ?? 0) + 1 } },
    ],
  });
  next = applyPreviewCommand(next, { type: "availability", ids: [item.id], available: false });
  const after = byId(serviceActivity(next, owner));
  for (const id of [
    `order:${preparing.id}`,
    `order:${ready.id}`,
    `request:${request.id}`,
    `menu:${item.id}`,
  ])
    assert.notEqual(after[id], before[id]);
  const unrelated = state.orders.find((row) => row.id !== preparing.id && row.id !== ready.id);
  assert.equal(after[`order:${unrelated.id}`], before[`order:${unrelated.id}`]);
  assert.equal(previewKitchenTickets(next).find((row) => row.id === preparing.id).status, "ready");
});

test("ended-visit orders and service requests never leak into the combined active-work activity", () => {
  const state = restaurantPreviewSeed();
  const next = {
    ...state,
    orders: [
      ...state.orders,
      { ...state.orders[0], id: "old-private-order", visitId: "old-ended-visit" },
    ],
    requests: [
      ...state.requests,
      { ...state.requests[0], id: "old-private-request", visitId: "old-ended-visit" },
    ],
  };
  const ids = serviceActivity(next, roleMember(state, "owner")).map((row) => row.id);
  assert.ok(!ids.includes("order:old-private-order"));
  assert.ok(!ids.includes("request:old-private-request"));
});

test("operational navigation keeps the selected person and safely round-trips saved detail identifiers", () => {
  const staff = "person/with?special&characters=1";
  const examples = [
    ["/floor-staff", "tables"],
    ["/floor-staff/tables/7", "tables", "table", "7"],
    ["/floor-staff/service-requests", "requests"],
    ["/floor-staff/manual-order", "manual"],
    ["/floor-staff/ready-to-serve", "orders"],
    ["/kitchen", "orders"],
    ["/kitchen/availability", "availability"],
    ["/kitchen/orders/ORDER%2F7%3Fx%3Dy", "orders", "order", "ORDER/7?x=y"],
    ["/cashier/bill-requests?bill=bill%3AV-7%2Fabc", "bills", "bill", "bill:V-7/abc"],
    ["/cashier/unpaid-visits?visit=bill%3AV-7", "unpaid", "visit", "bill:V-7"],
    ["/cashier/counter-tokens?token=A%2B1%26B", "counter", "token", "A+1&B"],
    ["/cashier/payment-history?receipt=REC%25encoded", "history", "receipt", "REC%encoded"],
  ];
  for (const [href, section, field, value] of examples) {
    const mapped = new URL(serviceOperationHref(href, staff), "https://example.invalid");
    assert.equal(mapped.pathname, "/service");
    assert.equal(mapped.searchParams.get("staff"), staff);
    assert.equal(mapped.searchParams.get("section"), section);
    if (field) assert.equal(mapped.searchParams.get(field), value);
  }
  assert.equal(
    new URL(serviceOperationHref("/cashier#details", staff), "https://example.invalid").hash,
    "#details",
  );
  for (const href of [
    "https://example.com/cashier",
    "//example.com/cashier",
    "mailto:hello@example.com",
    "/admin",
    "/service?section=orders",
  ])
    assert.equal(serviceOperationHref(href, staff), href);
});

test("navigation accepts detail pointers but drops forged role, permission and success parameters", () => {
  const state = restaurantPreviewSeed();
  const floor = roleMember(state, "floor");
  const initial = JSON.stringify(state);
  const href =
    "/cashier/bill-requests?bill=bill%3AV-7&staff=aarav-owner&role=owner&cashier=true&paid=1&confirmed=1&status=closed&section=history";
  const mapped = new URL(serviceOperationHref(href, floor.id), "https://example.invalid");
  assert.deepEqual([...mapped.searchParams.keys()].sort(), ["bill", "section", "staff"]);
  assert.equal(mapped.searchParams.get("staff"), floor.id);
  assert.equal(mapped.searchParams.get("section"), "bills");
  assert.equal(serviceAccess(floor).cashier, false);
  assert.equal(serviceAccess(floor).manage, false);
  assert.equal(JSON.stringify(state), initial);
});

test("stale service callbacks refresh assigned duties before dispatch and replay keeps earlier authorized work", () => {
  const storage = journalStorage();
  const owner = createRestaurantPreviewStore();
  owner.connect(storage);
  const floor = roleMember(owner.getSnapshot(), "floor");
  owner.dispatch({
    type: "adminStaffSave",
    draft: { ...floor, responsibilities: ["floor", "cashier"] },
    expectedRevision: floor.revision,
  });
  const operator = createRestaurantPreviewStore();
  operator.connect(storage);
  const allowed = operator.getSnapshot().staff.find((member) => member.id === floor.id);
  assert.equal(serviceAccess(allowed).cashier, true);
  operator.patchCashier({ ...operator.getSnapshot().cashier, lastPaymentMethod: "UPI" }, floor.id);
  owner.dispatch({
    type: "adminStaffSave",
    draft: { ...allowed, responsibilities: ["floor"] },
    expectedRevision: allowed.revision,
  });
  assert.equal(
    serviceAccess(operator.getSnapshot().staff.find((member) => member.id === floor.id)).cashier,
    true,
  );
  const eventCount = storage.records.size;
  assert.throws(
    () =>
      operator.patchCashier(
        { ...operator.getSnapshot().cashier, lastPaymentMethod: "Other" },
        floor.id,
      ),
    /responsibilities changed/,
  );
  assert.equal(storage.records.size, eventCount);
  assert.equal(operator.getSnapshot().cashier.lastPaymentMethod, "UPI");
  assert.equal(
    serviceAccess(operator.getSnapshot().staff.find((member) => member.id === floor.id)).cashier,
    false,
  );
  const reloaded = createRestaurantPreviewStore();
  reloaded.connect(storage);
  assert.equal(reloaded.getSnapshot().cashier.lastPaymentMethod, "UPI");
  assert.equal(
    serviceAccess(reloaded.getSnapshot().staff.find((member) => member.id === floor.id)).cashier,
    false,
  );
  for (const raw of storage.records.values()) assert.ok(!("audience" in JSON.parse(raw)));
});

test("role changes and layout choices cannot preserve a stale Kitchen action or enable inactive accounts", () => {
  const storage = journalStorage();
  const owner = createRestaurantPreviewStore();
  owner.connect(storage);
  const operator = createRestaurantPreviewStore();
  operator.connect(storage);
  const kitchen = roleMember(operator.getSnapshot(), "kitchen");
  const item = operator.getSnapshot().menu.items.find((row) => row.available);
  const command = { type: "availability", ids: [item.id], available: false };
  owner.dispatch({
    type: "adminStaffSave",
    draft: { ...kitchen, role: "floor", responsibilities: ["floor"] },
    expectedRevision: kitchen.revision,
  });
  const preferences = createServiceWorkspaceStore("preview:denied-service-action");
  preferences.connect();
  preferences.setView("combined");
  assert.throws(
    () => operator.dispatch(command, { actorId: kitchen.id, responsibility: "kitchen" }),
    /responsibilities changed/,
  );
  assert.equal(operator.getSnapshot().menu.items.find((row) => row.id === item.id).available, true);
  const inactive = operator.getSnapshot().staff.find((row) => !row.active);
  for (const actorId of [inactive.id, "missing-person"])
    assert.throws(
      () =>
        operator.dispatch(
          { type: "floorDrafts", patch: { manualOrderTable: 6 } },
          { actorId, responsibility: "floor" },
        ),
      /responsibilities changed/,
    );
  assert.throws(
    () => operator.dispatch(command, { actorId: kitchen.id, responsibility: "canUseService" }),
    /responsibilities changed/,
  );
});
