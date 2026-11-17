import assert from "node:assert/strict";
import test from "node:test";

import { emptyAdminMenuDraft } from "../data/static/admin-menu.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { adminActivity } from "./admin-activity.ts";
import { adminDashboardSummary } from "./admin-dashboard.ts";
import { adminDraftForItem, validateAdminMenuDraft } from "./admin-menu.ts";
import { emptyCashierPaymentDraft } from "./cashier-bills.ts";
import { completeToken, newTokenDraft } from "./cashier-counter-tokens.ts";
import { createCheckout } from "./customer-checkout.ts";
import { previewCounterTokens, previewCustomerMenu } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand } from "./restaurant-preview-model.ts";

const save = (state, draft, publish = true, overrides = {}) =>
  applyPreviewCommand(state, {
    type: "adminMenuSave",
    draft,
    publish,
    expectedRevision: state.menu.items.find((item) => item.id === draft.id)?.revision ?? 0,
    expectedDraftRevision: state.menuDrafts[draft.id]?.revision ?? 0,
    ...overrides,
  });

test("publishing requires a useful name, valid category and whole-rupee price", () => {
  assert.deepEqual(Object.keys(validateAdminMenuDraft(emptyAdminMenuDraft)).sort(), [
    "name",
    "price",
  ]);
  const draft = { ...emptyAdminMenuDraft, id: "test", name: "House soup", price: "160" };
  assert.deepEqual(validateAdminMenuDraft(draft), {});
  for (const price of ["NaN", "0", "-1", "160.50", "1e3", "100001"])
    assert.ok(validateAdminMenuDraft({ ...draft, price }).price);
  assert.ok(validateAdminMenuDraft({ ...draft, category: "unknown" }).category);
  assert.ok(validateAdminMenuDraft({ ...draft, image: "https://untrusted.example/photo" }).image);
});

test("incomplete drafts never change the published customer catalog", () => {
  const initial = restaurantPreviewSeed();
  const before = previewCustomerMenu(initial);
  const next = save(
    initial,
    { ...emptyAdminMenuDraft, id: "draft-only", name: "", price: "" },
    false,
  );
  assert.equal(next.menuDrafts["draft-only"].revision, 1);
  assert.deepEqual(previewCustomerMenu(next), before);
  assert.throws(() => save(next, next.menuDrafts["draft-only"].draft), /item name/);
});

test("a saved update stays unpublished until publishing and preserves accepted orders", () => {
  const initial = restaurantPreviewSeed();
  const original = initial.menu.items[0];
  const draft = {
    ...adminDraftForItem(original),
    name: "New paneer name",
    price: "380",
    fullDescription: "A longer description",
    customerLabel: "Bestseller",
    available: false,
  };
  const drafted = save(initial, draft, false);
  assert.equal(previewCustomerMenu(drafted).items[0].price, original.price);
  const published = save(drafted, draft);
  const customerItem = previewCustomerMenu(published).items.find((item) => item.id === original.id);
  assert.equal(customerItem.name, draft.name);
  assert.equal(customerItem.price, 380);
  assert.equal(customerItem.available, false);
  assert.equal(customerItem.fullDescription, draft.fullDescription);
  assert.equal(customerItem.customerLabel, "Bestseller");
  assert.equal(published.menuDrafts[original.id], undefined);
  assert.deepEqual(published.orders, initial.orders);
  assert.deepEqual(published.tokens, initial.tokens);
});

test("new published items join the shared customer/floor catalog without a required photo", () => {
  const initial = restaurantPreviewSeed();
  const draft = {
    ...emptyAdminMenuDraft,
    id: "new-house-item",
    name: "House soup",
    price: "160",
    allowInstructions: false,
  };
  const next = save(initial, draft);
  const menu = previewCustomerMenu(next);
  const item = menu.items.find((entry) => entry.id === draft.id);
  assert.equal(item.image, "");
  assert.equal(item.available, true);
  const checkout = createCheckout(
    menu,
    "spice-garden",
    { [draft.id]: 2 },
    { [draft.id]: "Old note" },
    { instructions: "", needsCutlery: false },
  );
  assert.equal(checkout.lines[0].price, 160);
  assert.equal(checkout.lines[0].instructions, "");
  assert.equal(next.menu.items.find((entry) => entry.id === draft.id).name, draft.name);
});

test("hiding a published item retains it for cart recovery and blocks new submissions", () => {
  const initial = restaurantPreviewSeed();
  const original = initial.menu.items[0];
  const next = save(initial, { ...adminDraftForItem(original), visible: false });
  const item = previewCustomerMenu(next).items.find((entry) => entry.id === original.id);
  assert.equal(item.visible, false);
  assert.equal(item.available, false);
  assert.throws(
    () =>
      createCheckout(
        previewCustomerMenu(next),
        "spice-garden",
        { [original.id]: 1 },
        {},
        { instructions: "", needsCutlery: false },
      ),
    /no longer available/,
  );
});

test("a stale Admin edit cannot overwrite Kitchen availability or a newer saved draft", () => {
  const initial = restaurantPreviewSeed();
  const original = initial.menu.items[0];
  const draft = adminDraftForItem(original);
  const changed = applyPreviewCommand(initial, {
    type: "availability",
    ids: [original.id],
    available: !original.available,
  });
  assert.throws(
    () => save(changed, draft, true, { expectedRevision: original.revision }),
    /changed in another screen/,
  );
  const newerDraft = save(initial, { ...draft, name: "New saved draft" }, false);
  assert.throws(
    () => save(newerDraft, draft, false, { expectedDraftRevision: 0 }),
    /changed in another screen/,
  );
  assert.equal(newerDraft.menuDrafts[draft.id].draft.name, "New saved draft");
});

test("availability confirmation is revision guarded and never changes accepted orders", () => {
  const initial = restaurantPreviewSeed();
  const original = initial.menu.items[0];
  const command = {
    type: "adminAvailability",
    id: original.id,
    available: false,
    expectedRevision: original.revision,
  };
  const changed = applyPreviewCommand(initial, command);
  assert.deepEqual(changed.orders, initial.orders);
  assert.equal(previewCustomerMenu(changed).items[0].available, false);
  assert.throws(() => applyPreviewCommand(changed, command), /item changed/);
});

test("reopening a saved draft cannot publish over a later Kitchen revision", () => {
  const initial = restaurantPreviewSeed();
  const item = initial.menu.items[0];
  const draft = { ...adminDraftForItem(item), name: "Saved name update" };
  let state = save(initial, draft, false);
  assert.equal(state.menuDrafts[item.id].baseRevision, item.revision);
  state = applyPreviewCommand(state, { type: "availability", ids: [item.id], available: false });
  assert.throws(() => save(state, draft), /changed in another screen/);
  assert.throws(() => save(state, draft, false), /changed in another screen/);
  assert.equal(state.menuDrafts[item.id].draft.name, draft.name);
  const latestMenu = state.menu;
  assert.throws(
    () =>
      applyPreviewCommand(state, {
        type: "adminMenuDiscardDraft",
        id: item.id,
        expectedDraftRevision: 0,
      }),
    /draft changed/,
  );
  state = applyPreviewCommand(state, {
    type: "adminMenuDiscardDraft",
    id: item.id,
    expectedDraftRevision: 1,
  });
  assert.equal(state.menuDrafts[item.id], undefined);
  assert.deepEqual(state.menu, latestMenu);
  state = save(state, {
    ...adminDraftForItem(state.menu.items[0]),
    name: "Reviewed latest update",
  });
  assert.equal(state.menu.items[0].name, "Reviewed latest update");
  assert.equal(state.menu.items[0].available, false);
});

test("hidden or repriced items block unpaid counter tokens while started payments can resolve", () => {
  const initial = restaurantPreviewSeed();
  const checkout = {
    ...createCheckout(
      previewCustomerMenu(initial),
      "spice-garden",
      { "paneer-tikka": 1 },
      {},
      { instructions: "", needsCutlery: false },
    ),
    method: "counter",
    paymentStatus: "idle",
    visitId: "ADMIN-TOKEN-VISIT",
    tableNumber: 6,
  };
  let state = applyPreviewCommand(initial, {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: checkout.visitId,
  });
  state = applyPreviewCommand(state, { type: "token", checkout, tokenId: "ADMIN-WAITING" });
  const token = previewCounterTokens(state).find((entry) => entry.id === "ADMIN-WAITING");
  const tokenDraft = newTokenDraft(token);
  tokenDraft.payment = {
    ...emptyCashierPaymentDraft,
    cashReceived: "400",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, tokenDraft, undefined, "recorded").result;
  assert.ok(result);
  const item = state.menu.items.find((entry) => entry.id === "paneer-tikka");
  for (const patch of [{ visible: false }, { price: "400" }]) {
    const changed = save(state, { ...adminDraftForItem(item), ...patch });
    const latestToken = previewCounterTokens(changed).find((entry) => entry.id === token.id);
    assert.ok(latestToken.unavailable.includes(checkout.lines[0].name));
    assert.match(
      completeToken(latestToken, tokenDraft, undefined, "recorded").error,
      /unavailable/,
    );
    assert.throws(
      () =>
        applyPreviewCommand(changed, {
          type: "cashier",
          patch: { tokenDrafts: { [token.id]: tokenDraft }, tokenResults: { [token.id]: result } },
        }),
      /unavailable/,
    );
  }
  const pending = completeToken(token, tokenDraft, undefined, "pending").result;
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: tokenDraft }, tokenResults: { [token.id]: pending } },
  });
  state = save(state, { ...adminDraftForItem(item), visible: false, price: "400" });
  state = applyPreviewCommand(state, {
    type: "cashier",
    patch: { tokenResults: { [token.id]: { ...pending, status: "sent" } } },
  });
  assert.equal(state.orders.filter((order) => order.id === pending.orderId).length, 1);
  assert.equal(state.orders.find((order) => order.id === pending.orderId).total, checkout.total);
});

test("preview readiness is announced after journal replay, including empty or blocked storage", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const writer = createRestaurantPreviewStore();
  writer.connect(storage);
  writer.dispatch({
    type: "adminMenuSave",
    draft: { ...emptyAdminMenuDraft, id: "ready-item", name: "Ready item", price: "160" },
    publish: true,
    expectedRevision: 0,
    expectedDraftRevision: 0,
  });
  const reader = createRestaurantPreviewStore();
  assert.equal(reader.getReady(), false);
  assert.equal(reader.getServerReady(), false);
  const openings = [];
  const unsubscribe = reader.subscribe(() => {
    if (reader.getReady()) openings.push(reader.getSnapshot().menu.items.map((item) => item.id));
  });
  reader.connect(storage);
  assert.equal(reader.getReady(), true);
  assert.ok(openings[0].includes("ready-item"));
  unsubscribe();
  const empty = createRestaurantPreviewStore();
  let announced = false;
  empty.subscribe(() => {
    announced = empty.getReady();
  });
  empty.connect();
  assert.equal(announced, true);
  const blocked = createRestaurantPreviewStore();
  blocked.connect({
    ...storage,
    get length() {
      throw new Error("Blocked storage");
    },
  });
  assert.equal(blocked.getReady(), true);
});

test("availability reset preserves published content and newly created catalog items", () => {
  let state = restaurantPreviewSeed();
  const id = state.menu.items[0].id;
  state = save(state, {
    ...adminDraftForItem(state.menu.items[0]),
    name: "Updated name",
    price: "399",
    available: false,
  });
  state = save(state, {
    ...emptyAdminMenuDraft,
    id: "new-house-item",
    name: "House soup",
    price: "160",
  });
  const next = applyPreviewCommand(state, { type: "resetMenu" });
  assert.equal(next.menu.items.find((item) => item.id === id).price, 399);
  assert.equal(next.menu.items.find((item) => item.id === id).name, "Updated name");
  assert.equal(next.menu.items.find((item) => item.id === id).available, true);
  assert.ok(next.menu.items.find((item) => item.id === "new-house-item"));
});

test("reordering changes menu order without fabricating new unseen revisions", () => {
  const state = restaurantPreviewSeed();
  const category = state.menu.items[0].category;
  const ids = state.menu.items
    .filter((item) => item.category === category)
    .map((item) => item.id)
    .reverse();
  const before = Object.fromEntries(
    adminActivity(state).map((event) => [event.id, event.revision]),
  );
  const next = applyPreviewCommand(state, { type: "reorderMenu", ids, category });
  assert.deepEqual(
    next.menu.items.filter((item) => item.category === category).map((item) => item.id),
    ids,
  );
  assert.deepEqual(
    Object.fromEntries(adminActivity(next).map((event) => [event.id, event.revision])),
    before,
  );
  assert.throws(
    () => applyPreviewCommand(next, { type: "reorderMenu", ids: [], category }),
    /category changed/,
  );
});

test("drafts and publishing replay across tabs and session-only storage stays usable", () => {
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
  const b = createRestaurantPreviewStore();
  b.connect(storage);
  const draft = { ...emptyAdminMenuDraft, id: "shared-house", name: "House soup", price: "160" };
  a.dispatch({
    type: "adminMenuSave",
    draft,
    publish: false,
    expectedRevision: 0,
    expectedDraftRevision: 0,
  });
  b.refresh();
  assert.equal(b.getSnapshot().menuDrafts[draft.id].draft.name, draft.name);
  b.dispatch({
    type: "adminMenuSave",
    draft,
    publish: true,
    expectedRevision: 0,
    expectedDraftRevision: 1,
  });
  a.refresh();
  assert.equal(
    previewCustomerMenu(a.getSnapshot()).items.find((item) => item.id === draft.id).price,
    160,
  );
  const reload = createRestaurantPreviewStore();
  reload.connect(storage);
  assert.deepEqual(reload.getSnapshot(), a.getSnapshot());
  const blocked = createRestaurantPreviewStore();
  blocked.connect({
    ...storage,
    setItem() {
      throw new Error("Quota full");
    },
  });
  blocked.dispatch({
    type: "adminMenuSave",
    draft: { ...draft, id: "session-only", name: "Session soup" },
    publish: false,
    expectedRevision: 0,
    expectedDraftRevision: 0,
  });
  assert.ok(blocked.getSnapshot().menuDrafts["session-only"]);
});

test("duplicate item names and unavailable data never replace the catalog", () => {
  const initial = restaurantPreviewSeed();
  const draft = { ...adminDraftForItem(initial.menu.items[0]), id: "duplicate" };
  assert.throws(() => save(initial, draft), /Another menu item/);
  assert.equal(initial.menu.items.length, restaurantPreviewSeed().menu.items.length);
});

test("Admin service totals use the same confirmed receipts as Cashier and ignore elapsed time", () => {
  const state = restaurantPreviewSeed();
  const summary = adminDashboardSummary(state);
  assert.equal(
    summary.collected,
    summary.mix.reduce((total, entry) => total + entry.amount, 0),
  );
  assert.equal(summary.tables.length, state.tables.filter((table) => table.visitId).length);
  assert.equal(
    summary.requests.length,
    state.requests.filter(
      (request) =>
        !request.completed && state.tables.some((table) => table.visitId === request.visitId),
    ).length,
  );
  const later = {
    ...state,
    tables: state.tables.map((table) => ({ ...table, minutes: table.minutes + 10 })),
    orders: state.orders.map((order) => ({ ...order, minutes: (order.minutes ?? 0) + 10 })),
  };
  assert.deepEqual(adminActivity(later), adminActivity(state));
});
