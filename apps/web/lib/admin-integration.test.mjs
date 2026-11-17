import assert from "node:assert/strict";
import test from "node:test";

import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { adminReviewSteps } from "./admin-configuration.ts";
import { adminDeviceObservation } from "./admin-devices.ts";
import { filterAdminMenu, isAdminMenuItemVisible } from "./admin-menu.ts";
import { adminPaymentSummary, validateBillingSettings } from "./admin-records.ts";
import { parseMenuCsv } from "./admin-setup.ts";
import { completeToken, newTokenDraft, tokenBill } from "./cashier-counter-tokens.ts";
import { cashierItemLabel } from "./cashier-receipts.ts";
import { createCheckout } from "./customer-checkout.ts";
import { buildManualOrder } from "./floor-manual-order.ts";
import { configuredItemId, normalizeMenuSelections, resolveMenuItem } from "./menu-options.ts";
import {
  previewCounterTokens,
  previewCustomerMenu,
  previewKitchenTickets,
} from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply, previewBill } from "./restaurant-preview-model.ts";

const seed = () =>
  apply(restaurantPreviewSeed(), {
    type: "startVisit",
    table: 6,
    guests: 2,
    visitId: "ADMIN-GAPS",
  });
function checkout(state, cart = { "paneer-tikka": 1 }) {
  return {
    ...createCheckout(
      previewCustomerMenu(state),
      "spice-garden",
      cart,
      {},
      { instructions: "Table note", needsCutlery: false },
    ),
    visitId: "ADMIN-GAPS",
    tableNumber: 6,
  };
}
function order(state, cart) {
  return {
    ...checkout(state, cart),
    orderId: "GAP-ORDER",
    submittedAt: 1,
    status: "awaiting-staff",
  };
}
const save = (state, kind, value) =>
  apply(state, {
    type: "adminSetupDraft",
    kind,
    value,
    expectedRevision: state.adminSetupDrafts[kind].revision,
  });

test("Admin availability filters match the published customer catalog when a category is hidden", () => {
  const initial = seed();
  const categories = initial.adminSetupDrafts.categories.value.map((row) =>
    row.id === "small-plates" ? { ...row, visible: false } : row,
  );
  const state = save(initial, "categories", categories);
  const available = filterAdminMenu(state.menu.items, "all", "", "available", categories);
  const hidden = filterAdminMenu(state.menu.items, "all", "", "hidden", categories);
  const customerAvailable = previewCustomerMenu(state).items.filter((item) => item.available);
  assert.deepEqual(
    available.map((item) => item.id).sort(),
    customerAvailable.map((item) => item.id).sort(),
  );
  assert.ok(hidden.some((item) => item.category === "small-plates" && item.available));
  assert.ok(available.every((item) => isAdminMenuItemVisible(item, categories)));
  assert.equal(
    available.some((item) => hidden.includes(item)),
    false,
  );
});

test("obsolete modifier choices can be repaired without losing quantity, notes or valid extras", () => {
  let state = seed();
  const originalMenu = previewCustomerMenu(state);
  const oldId = configuredItemId("paneer-tikka", {
    size: ["large"],
    spice: ["hot"],
    extras: ["cheese"],
  });
  const oldItem = resolveMenuItem(originalMenu, oldId);
  const groups = oldItem.optionGroups
    .filter((group) => group.id !== "spice")
    .map((group) =>
      group.id === "size"
        ? { ...group, options: group.options.filter((option) => option.id !== "large") }
        : group,
    );
  state = apply(state, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups,
    expectedRevision: state.optionGroups["paneer-tikka"].revision,
    requiresSelection: true,
  });
  const menu = previewCustomerMenu(state);
  assert.equal(resolveMenuItem(menu, oldId).configurationInvalid, true);
  const repaired = normalizeMenuSelections(groups, oldItem.optionSelections);
  assert.deepEqual(repaired, { size: [], extras: ["cheese"] });
  assert.equal(
    resolveMenuItem(menu, configuredItemId("paneer-tikka", repaired)).configurationInvalid,
    true,
  );
  repaired.size = ["regular"];
  const newId = configuredItemId("paneer-tikka", repaired);
  const checkout = createCheckout(
    menu,
    "spice-garden",
    { [newId]: 3 },
    { [newId]: "No onion" },
    { instructions: "Bring together", needsCutlery: false },
  );
  assert.equal(checkout.lines[0].quantity, 3);
  assert.equal(checkout.lines[0].instructions, "No onion");
  assert.equal(checkout.lines[0].price, 350);
  assert.deepEqual(
    checkout.lines[0].selectedOptions.map((option) => option.name),
    ["Regular", "Cheese"],
  );
  assert.deepEqual(
    normalizeMenuSelections(groups, { size: [], extras: ["cheese", "cheese", "removed"] }),
    { size: [], extras: ["cheese"] },
  );
  assert.deepEqual(normalizeMenuSelections(groups, {}).size, ["regular"]);
});

test("a configured dish URL resolves in a fresh session without an existing cart line", () => {
  const id = configuredItemId("paneer-tikka", { size: ["large"], extras: ["cheese"] });
  const freshMenu = previewCustomerMenu(seed());
  assert.equal(
    freshMenu.items.some((item) => item.id === id),
    false,
  );
  const linkedItem = resolveMenuItem(freshMenu, id);
  assert.equal(linkedItem.baseItemId, "paneer-tikka");
  assert.equal(linkedItem.configurationInvalid, false);
  assert.equal(linkedItem.price, 410);
  assert.equal(resolveMenuItem(freshMenu, linkedItem.baseItemId).available, true);
});

test("category names, order and visibility reach guests without rewriting accepted snapshots", () => {
  let state = seed();
  const snapshot = order(state);
  state = apply(state, { type: "order", order: snapshot });
  const rows = [...state.adminSetupDrafts.categories.value]
    .reverse()
    .map((row) => (row.id === "small-plates" ? { ...row, name: "Starters", visible: false } : row));
  const next = save(state, "categories", rows);
  const menu = previewCustomerMenu(next);
  assert.equal(menu.categories[0].id, rows[0].id);
  assert.equal(
    menu.categories.some((row) => row.id === "small-plates"),
    false,
  );
  assert.equal(menu.items.find((row) => row.id === "paneer-tikka").available, false);
  assert.deepEqual(next.orders, state.orders);
  assert.throws(
    () => apply(next, { type: "order", order: { ...snapshot, id: "another", orderId: "another" } }),
    /sold out/,
  );
});

test("new categories and uploaded item photos publish and remain valid for CSV imports", () => {
  let state = seed();
  state = save(state, "categories", [
    ...state.adminSetupDrafts.categories.value,
    { id: "specials", name: "Specials", description: "Today", visible: true },
  ]);
  const categories = state.adminSetupDrafts.categories.value.map((row) => ({
    id: row.id,
    label: row.name,
  }));
  const [row] = parseMenuCsv(
    "category,name,price,description,food_type,available,image\nSpecials,Chef plate,200,,Vegetarian,true,chef.webp",
    state.menu.items,
    {},
    categories,
  );
  assert.deepEqual(row.issues, []);
  assert.equal(row.imageFilename, "chef.webp");
  const image = "data:image/webp;base64,YWJj";
  state = apply(state, {
    type: "adminMenuSave",
    draft: { ...row.draft, id: "chef", image },
    publish: true,
    expectedRevision: 0,
    expectedDraftRevision: 0,
  });
  assert.equal(previewCustomerMenu(state).items.find((item) => item.id === "chef").image, image);
});

test("profile identity, logo, welcome text and instruction rules reach customer menus", () => {
  let state = seed();
  state = save(state, "profile", {
    ...state.adminSetupDrafts.profile.value,
    name: "Garden Kitchen",
    welcome: "Welcome to our table",
    logo: "data:image/png;base64,YWJj",
  });
  state = save(state, "rules", { ...state.adminSetupDrafts.rules.value, itemInstructions: false });
  const menu = previewCustomerMenu(state);
  assert.equal(menu.restaurant.name, "Garden Kitchen");
  assert.equal(menu.restaurant.welcome, "Welcome to our table");
  assert.ok(menu.restaurant.logo);
  assert.ok(menu.items.every((item) => !item.allowInstructions));
});

test("modifier variants remain distinct, charge extras once and reach Kitchen and Admin snapshots", () => {
  let state = seed();
  const regular = configuredItemId("paneer-tikka", { size: ["regular"] });
  const large = configuredItemId("paneer-tikka", { size: ["large"], extras: ["cheese"] });
  const menu = previewCustomerMenu(state);
  assert.equal(resolveMenuItem(menu, large).price, 410);
  const configured = resolveMenuItem(menu, large);
  assert.equal(
    resolveMenuItem(
      { items: [configured, ...menu.items.filter((item) => item.id !== "paneer-tikka")] },
      large,
    ),
    undefined,
  );
  const nested = {
    ...menu,
    items: menu.items.map((item) =>
      item.id === "paneer-tikka" ? resolveMenuItem(menu, "paneer-tikka") : item,
    ),
  };
  assert.equal(resolveMenuItem(nested, large).price, 410);
  const saved = order(state, { [regular]: 1, [large]: 2 });
  assert.equal(saved.subtotal, 1140);
  assert.equal(saved.lines.length, 2);
  assert.equal(saved.lines[1].selectedOptions.find((option) => option.name === "Cheese").price, 30);
  state = apply(state, { type: "order", order: saved });
  assert.match(
    previewKitchenTickets(state).find((row) => row.id === saved.orderId).items[1].note,
    /Large.*Cheese/,
  );
  const record = state.optionGroups["paneer-tikka"];
  const changed = apply(state, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: record.groups.map((group) =>
      group.id === "extras"
        ? {
            ...group,
            options: group.options.map((option) => ({ ...option, price: option.price + 10 })),
          }
        : group,
    ),
    expectedRevision: record.revision,
  });
  assert.deepEqual(changed.orders, state.orders);
  assert.throws(
    () => apply(changed, { type: "order", order: { ...saved, id: "stale", orderId: "stale" } }),
    /price changed/,
  );
});

test("missing, excessive and removed modifier choices cannot be submitted", () => {
  const state = seed();
  const menu = previewCustomerMenu(state);
  for (const selections of [
    { size: ["absent"] },
    { size: ["regular", "large"] },
    { unknown: ["value"] },
  ]) {
    const id = configuredItemId("paneer-tikka", selections);
    assert.equal(resolveMenuItem(menu, id).configurationInvalid, true);
    assert.throws(() => checkout(state, { [id]: 1 }), /no longer available/);
  }
});

test("staff modifier pricing matches guest pricing and produces an accepted order", () => {
  const state = seed();
  const menu = previewCustomerMenu(state);
  const id = configuredItemId("paneer-tikka", { size: ["large"] });
  const result = buildManualOrder(
    {
      visitId: "ADMIN-GAPS",
      key: "manual",
      lines: [{ itemId: id, quantity: 2, note: "No onion" }],
      note: "Staff note",
    },
    state.tables.find((row) => row.number === 6),
    menu.items,
    "MANUAL-GAPS",
    menu.billing,
  );
  assert.equal(result.ok, true);
  assert.equal(result.order.total, checkout(state, { [id]: 2 }).total);
  const next = apply(state, { type: "order", order: result.order.customerOrder });
  assert.equal(next.orders.at(-1).status, "Accepted");
  assert.match(previewKitchenTickets(next).at(-1).items[0].note, /Large.*No onion/);
});

test("billing charges apply to new checkouts, preserve orders and freeze active visit payment choices", () => {
  let state = seed();
  const original = order(state);
  state = apply(state, { type: "order", order: original });
  const settings = {
    ...state.billingDraft.settings,
    serviceFee: "7",
    chargeMode: "percent",
    taxPercent: "5.25",
    roundOff: true,
    guestMethods: { later: false, counter: true, upi: false },
  };
  const next = apply(state, { type: "adminBillingDraft", settings, expectedRevision: 0 });
  const fresh = checkout(next);
  assert.equal(fresh.serviceFee, 22.4);
  assert.equal(fresh.taxes, 16.8);
  assert.equal(fresh.roundOff, -0.2);
  assert.equal(fresh.total, 359);
  assert.deepEqual(next.orders, state.orders);
  assert.equal(next.visitPaymentMethods["ADMIN-GAPS"].later, true);
  assert.throws(
    () =>
      apply(next, {
        type: "order",
        order: { ...original, id: "old-charge", orderId: "old-charge" },
      }),
    /charges changed/,
  );
  const bill = previewBill(
    next,
    next.tables.find((row) => row.number === 6),
  );
  assert.equal(
    bill.items.reduce((sum, row) => sum + row.amount, bill.charges),
    0,
  ); // awaiting acceptance
  assert.ok(
    validateBillingSettings({ ...settings, guestMethods: { ...settings.guestMethods, upi: true } })
      .guestMethods,
  );
});

test("edited counter tokens preserve variant identity, notes, prices and final charges", () => {
  let state = seed();
  const a = configuredItemId("paneer-tikka", { size: ["regular"] });
  const b = configuredItemId("paneer-tikka", { size: ["large"] });
  const saved = checkout(state, { [a]: 1, [b]: 2 });
  state = apply(state, {
    type: "token",
    tokenId: "GAP-TOKEN",
    checkout: { ...saved, method: "counter" },
  });
  const token = previewCounterTokens(state).find((row) => row.id === "GAP-TOKEN");
  const draft = newTokenDraft(token);
  draft.quantities = [0, 1];
  draft.payment = {
    ...draft.payment,
    cashReceived: "1000",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded");
  assert.ok(result.result);
  state = apply(state, {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result.result } },
  });
  const line = state.orders.at(-1).customerOrder.lines[0];
  assert.equal(line.id, b);
  assert.equal(line.quantity, 1);
  assert.equal(line.selectedOptions[0].name, "Large");
  assert.equal(
    state.orders.at(-1).total,
    tokenBill(token, draft).items.reduce(
      (sum, row) => sum + row.amount,
      tokenBill(token, draft).charges,
    ),
  );
});

test("ordering and guest request switches enforce boundaries without blocking staff service", () => {
  let state = seed();
  state = save(state, "rules", {
    ...state.adminSetupDrafts.rules.value,
    customerOrdering: false,
    serviceRequests: false,
    billRequests: false,
  });
  assert.throws(
    () => apply(state, { type: "order", order: order(state) }),
    /Customer ordering is disabled/,
  );
  const request = {
    id: "help",
    visitId: "ADMIN-GAPS",
    table: 6,
    label: "Water",
    image: "",
    message: "Water",
    minutes: 0,
    completed: false,
  };
  assert.throws(
    () => apply(state, { type: "request", request: { ...request, source: "Customer QR" } }),
    /disabled/,
  );
  assert.equal(apply(state, { type: "request", request }).requests.at(-1).id, "help");
  assert.throws(() => apply(state, { type: "requestBill", visitId: "ADMIN-GAPS" }), /disabled/);
  state = save(state, "rules", {
    ...state.adminSetupDrafts.rules.value,
    customerOrdering: true,
    requireAcceptance: false,
  });
  assert.equal(
    apply(state, { type: "order", order: order(state) }).orders.at(-1).status,
    "Accepted",
  );
});

test("nine readiness checks require QR and device evidence and invalidate changed table versions", () => {
  let state = seed();
  assert.equal(adminReviewSteps(state).length, 9);
  assert.equal(adminReviewSteps(state).find((row) => row.id === "qr").available, false);
  for (const table of state.tables)
    state = apply(state, {
      type: "adminQrEvidence",
      number: table.number,
      setupRevision: table.setupRevision ?? 0,
      printed: true,
    });
  assert.equal(adminReviewSteps(state).find((row) => row.id === "qr").available, true);
  const table = state.tables[0];
  state = apply(state, {
    type: "adminTable",
    number: table.number,
    seats: table.seats,
    area: "Indoor",
    create: false,
    expectedRevision: table.setupRevision ?? 0,
    name: "Renamed",
  });
  assert.equal(adminReviewSteps(state).find((row) => row.id === "qr").available, false);
  assert.throws(
    () =>
      apply(state, {
        type: "adminQrEvidence",
        number: table.number,
        setupRevision: 0,
        printed: true,
      }),
    /changed/,
  );
  assert.equal(adminReviewSteps(state).find((row) => row.id === "notifications").available, false);
});

test("payment mix counts completed collections and distinct visits without failed or pending attempts", () => {
  const result = adminPaymentSummary([
    { visit: "A", method: "Cash", amount: 100, status: "Completed", visitSettled: true },
    { visit: "A", method: "UPI", amount: 50, status: "Completed", visitSettled: true },
    { visit: "B", method: "Cash", amount: 50, status: "Completed", visitSettled: true },
    { visit: "C", method: "UPI", amount: 500, status: "Pending" },
    { visit: "A", method: "Cash", amount: 10, status: "Refunded" },
  ]);
  assert.equal(result.visits, 2);
  assert.equal(result.average, 100);
  assert.equal(result.methods.find((row) => row.method === "Cash").percent, 75);
});

test("device registration, checks and removal replay across tabs and reject stale writes", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (i) => [...values.keys()][i],
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  };
  const a = createRestaurantPreviewStore();
  a.connect(storage);
  const device = {
    id: "browser:floor",
    label: "Floor",
    role: "floor",
    browser: "Test browser",
    permission: "granted",
    soundConfirmed: true,
    reconnectAt: "2026-11-10T12:00:00Z",
    checkedAt: "2026-11-10T12:00:00Z",
    revision: 0,
  };
  a.dispatch({ type: "adminDevice", device, expectedRevision: 0 });
  const b = createRestaurantPreviewStore();
  b.connect(storage);
  assert.deepEqual(b.getSnapshot().devices, a.getSnapshot().devices);
  assert.throws(() => b.dispatch({ type: "adminDevice", device, expectedRevision: 0 }), /changed/);
  b.dispatch({ type: "adminDeviceRemove", id: device.id, expectedRevision: 1 });
  a.refresh();
  assert.deepEqual(a.getSnapshot().devices, {});
});

test("paid defaults are charged once and an optional default can be explicitly deselected", () => {
  const state = seed();
  let menu = previewCustomerMenu(state);
  menu = {
    ...menu,
    items: menu.items.map((item) =>
      item.id === "paneer-tikka"
        ? {
            ...item,
            optionGroups: [
              {
                id: "extra",
                name: "Extra",
                instruction: "Optional",
                min: 0,
                max: 1,
                options: [{ id: "cheese", name: "Cheese", price: 30, default: true }],
              },
            ],
          }
        : item,
    ),
  };
  const resolved = resolveMenuItem(menu, "paneer-tikka");
  assert.equal(resolved.price, 350);
  const cartMenu = {
    ...menu,
    items: menu.items.map((item) => (item.id === resolved.id ? resolved : item)),
  };
  const saved = createCheckout(
    cartMenu,
    "spice-garden",
    { "paneer-tikka": 2 },
    {},
    { instructions: "", needsCutlery: false },
  );
  assert.equal(saved.subtotal, 700);
  const id = configuredItemId("paneer-tikka", { extra: [] });
  assert.notEqual(id, "paneer-tikka");
  assert.equal(resolveMenuItem(cartMenu, id).price, 320);
  assert.deepEqual(resolveMenuItem(cartMenu, id).selectedOptions, []);
});

test("older configuration journal fields migrate without losing identity or enabling online UPI", () => {
  let state = seed();
  const profile = { ...state.adminSetupDrafts.profile.value, name: "Previous preview name" };
  delete profile.logo;
  delete profile.welcome;
  state = save(state, "profile", profile);
  assert.equal(state.adminSetupDrafts.profile.value.name, "Previous preview name");
  assert.equal(state.adminSetupDrafts.profile.value.logo, "");
  const settings = {
    ...state.billingDraft.settings,
    serviceFee: "42",
    guestMethods: { later: true, counter: true, upi: true },
  };
  delete settings.chargeMode;
  delete settings.chargeLabel;
  delete settings.upiLabel;
  delete settings.roundOff;
  state = apply(state, { type: "adminBillingDraft", expectedRevision: 0, settings });
  assert.equal(state.billingDraft.settings.serviceFee, "42");
  assert.equal(state.billingDraft.settings.guestMethods.upi, false);
  assert.equal(state.billingDraft.settings.chargeMode, "flat");
});

test("same-price counter variants retain distinct labels and notes when one line is removed", () => {
  let state = seed();
  const mild = configuredItemId("paneer-tikka", { size: ["regular"], spice: ["mild"] });
  const hot = configuredItemId("paneer-tikka", { size: ["regular"], spice: ["hot"] });
  const saved = checkout(state, { [mild]: 2, [hot]: 3 });
  saved.method = "counter";
  saved.lines[0].instructions = "For the child";
  saved.lines[1].instructions = "Chutney on the side";
  state = apply(state, { type: "token", tokenId: "SAME-PRICE", checkout: saved });
  const token = previewCounterTokens(state).find((row) => row.id === "SAME-PRICE");
  assert.notEqual(cashierItemLabel(token.items[0]), cashierItemLabel(token.items[1]));
  assert.match(cashierItemLabel(token.items[0]), /Mild/);
  assert.match(cashierItemLabel(token.items[1]), /Hot/);
  assert.notEqual(token.items[0].lineId, token.items[1].lineId);
  const draft = newTokenDraft(token);
  draft.quantities = [0, 3];
  draft.payment = {
    ...draft.payment,
    cashReceived: "2000",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = completeToken(token, draft, undefined, "recorded");
  assert.ok(result.result);
  state = apply(state, {
    type: "cashier",
    patch: { tokenDrafts: { [token.id]: draft }, tokenResults: { [token.id]: result.result } },
  });
  const line = state.orders.at(-1).customerOrder.lines[0];
  assert.equal(line.id, hot);
  assert.equal(line.quantity, 3);
  assert.equal(line.instructions, "Chutney on the side");
  const bill = previewBill(
    state,
    state.tables.find((row) => row.number === 6),
  );
  assert.match(cashierItemLabel(bill.items[0]), /Hot/);
  assert.ok(bill.items[0].lineId.endsWith(hot));
});

test("fresh permission and browser observations replace stale granted device evidence", () => {
  const previous = {
    id: "floor-device",
    label: "Floor",
    role: "floor",
    browser: "Browser A",
    permission: "granted",
    soundConfirmed: true,
    reconnectAt: "2026-11-10T12:00:00Z",
    checkedAt: "2026-11-10T12:00:00Z",
    revision: 1,
  };
  const observation = {
    id: previous.id,
    label: previous.label,
    role: previous.role,
    browser: previous.browser,
    permission: "denied",
    checkedAt: "2026-11-10T12:05:00Z",
  };
  const revoked = adminDeviceObservation(previous, observation);
  assert.equal(revoked.permission, "denied");
  assert.equal(revoked.soundConfirmed, false);
  assert.equal(revoked.reconnectAt, "");
  const changedBrowser = adminDeviceObservation(previous, {
    ...observation,
    permission: "granted",
    browser: "Browser B",
  });
  assert.equal(changedBrowser.soundConfirmed, false);
  const unchanged = adminDeviceObservation(previous, { ...observation, permission: "granted" });
  assert.equal(unchanged.soundConfirmed, true);
  assert.equal(unchanged.reconnectAt, previous.reconnectAt);
});
