import assert from "node:assert/strict";
import test from "node:test";

import { adminConfigurationSeed } from "../data/static/admin-configuration.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { adminActivity } from "./admin-activity.ts";
import {
  adminReviewSignature,
  adminReviewSteps,
  validateAdminConfiguration,
} from "./admin-configuration.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

const seed = () => adminConfigurationSeed();
function evidence(state) {
  return [
    ...state.tables
      .filter((table) => table.enabled !== false)
      .map((table) => ({
        type: "adminQrEvidence",
        number: table.number,
        setupRevision: table.setupRevision ?? 0,
        printed: true,
      })),
    ...["kitchen", "floor", "cashier"].map((role) => ({
      type: "adminDevice",
      expectedRevision: 0,
      device: {
        id: role,
        label: role,
        role,
        browser: "Synthetic test browser",
        permission: "granted",
        soundConfirmed: true,
        reconnectAt: "2026-11-10T12:00:00Z",
        checkedAt: "2026-11-10T12:00:00Z",
        revision: 0,
      },
    })),
  ];
}
function setupValue(kind) {
  return kind === "notifications" ? { ...seed()[kind].value, sound: true } : seed()[kind].value;
}
function saveAll(state) {
  let next = state;
  for (const kind of ["profile", "categories", "rules", "notifications"])
    next = apply(next, {
      type: "adminSetupDraft",
      kind,
      value: setupValue(kind),
      expectedRevision: 0,
    });
  for (const command of evidence(next)) next = apply(next, command);
  return apply(next, {
    type: "adminBillingDraft",
    settings: state.billingDraft.settings,
    expectedRevision: 0,
  });
}
function reviewAll(state) {
  let next = state;
  for (const step of adminReviewSteps(state))
    next = apply(next, {
      type: "adminSetupReview",
      id: step.id,
      expectedRevision: step.revision,
      checked: true,
    });
  return next;
}

test("all configuration fixtures validate and each seed is isolated", () => {
  const values = seed();
  for (const kind of Object.keys(values))
    assert.deepEqual(validateAdminConfiguration(kind, values[kind].value), {});
  values.profile.value.name = "Other";
  assert.equal(seed().profile.value.name, "Spice Garden");
});
test("profile validates required identity, contact, initials and address limits", () => {
  const profile = seed().profile.value;
  for (const patch of [
    { name: " " },
    { name: "x".repeat(81) },
    { outlet: "" },
    { initials: "TOOLONG" },
    { email: "invalid" },
    { phone: "123" },
    { phone: "++919876543210" },
    { address: "" },
    { address: "x".repeat(241) },
  ])
    assert.ok(Object.keys(validateAdminConfiguration("profile", { ...profile, ...patch })).length);
});
test("rule drafts preserve required enum and boolean vocabulary", () => {
  const value = seed().rules.value;
  for (const patch of [
    { visitStart: "auto" },
    { guestCount: "any" },
    { assistedOrders: "true" },
    { serviceRequests: 1 },
    { message: "x".repeat(141) },
  ])
    assert.ok(Object.keys(validateAdminConfiguration("rules", { ...value, ...patch })).length);
});
test("notification settings reject invalid volume, reminders and station labels", () => {
  const value = seed().notifications.value;
  for (const patch of [
    { volume: "" },
    { volume: "-1" },
    { volume: "101" },
    { volume: "0.5" },
    { reminderMinutes: "0" },
    { reminderMinutes: "31" },
    { kitchenLabel: " " },
    { floorLabel: "x".repeat(61) },
    { sound: "yes" },
  ])
    assert.ok(
      Object.keys(validateAdminConfiguration("notifications", { ...value, ...patch })).length,
    );
});
test("category layouts need stable unique identities, names and a visible section", () => {
  const rows = seed().categories.value;
  assert.ok(Object.keys(validateAdminConfiguration("categories", [])).length);
  assert.ok(
    Object.keys(
      validateAdminConfiguration(
        "categories",
        rows.map((row) => ({ ...row, visible: false })),
      ),
    ).length,
  );
  for (const patch of [
    { id: rows[1].id },
    { name: rows[1].name.toUpperCase() },
    { name: "" },
    { name: "x".repeat(61) },
    { description: "x".repeat(141) },
    { visible: "true" },
  ])
    assert.ok(
      Object.keys(
        validateAdminConfiguration("categories", [{ ...rows[0], ...patch }, ...rows.slice(1)]),
      ).length,
    );
});
test("published category removal is protected while renaming/hiding drafts preserves catalog", () => {
  const state = restaurantPreviewSeed();
  const rows = state.adminSetupDrafts.categories.value;
  const used = rows.find((row) => state.menu.items.some((item) => item.category === row.id));
  assert.throws(
    () =>
      apply(state, {
        type: "adminSetupDraft",
        kind: "categories",
        value: rows.filter((row) => row.id !== used.id),
        expectedRevision: 0,
      }),
    /published items/,
  );
  const next = apply(state, {
    type: "adminSetupDraft",
    kind: "categories",
    value: rows.map((row) =>
      row.id === used.id ? { ...row, name: "Proposed name", visible: false } : row,
    ),
    expectedRevision: 0,
  });
  assert.deepEqual(next.menu, state.menu);
  assert.deepEqual(next.orders, state.orders);
});

test("category validation identifies stable fields for blank, duplicate and long descriptions", () => {
  const rows = seed().categories.value;
  const blank = validateAdminConfiguration(
    "categories",
    rows.map((row, index) => (index === 0 ? { ...row, name: "" } : row)),
  );
  assert.ok(blank[`category-${rows[0].id}-name`]);
  const duplicate = validateAdminConfiguration(
    "categories",
    rows.map((row, index) => (index === 1 ? { ...row, name: rows[0].name } : row)),
  );
  assert.ok(duplicate[`category-${rows[0].id}-name`]);
  assert.ok(duplicate[`category-${rows[1].id}-name`]);
  const long = validateAdminConfiguration("categories", [
    { ...rows[0], description: "x".repeat(141) },
    ...rows.slice(1),
  ]);
  assert.ok(long[`category-${rows[0].id}-description`]);
});
test("draft saves reject stale revisions, deep clone values and preserve all operational state", () => {
  const state = restaurantPreviewSeed();
  const value = { ...seed().profile.value, name: "Proposed restaurant" };
  const command = { type: "adminSetupDraft", kind: "profile", value, expectedRevision: 0 };
  const next = apply(state, command);
  assert.equal(next.adminSetupDrafts.profile.revision, 1);
  for (const field of [
    "menu",
    "orders",
    "tables",
    "tokens",
    "cashier",
    "staff",
    "orderingPaused",
    "closedVisits",
  ])
    assert.deepEqual(next[field], state[field]);
  value.name = "Mutated";
  assert.equal(next.adminSetupDrafts.profile.value.name, "Proposed restaurant");
  assert.throws(() => apply(next, command), /changed/);
});
test("unprepared checklist steps cannot be marked or completed", () => {
  const state = restaurantPreviewSeed();
  const steps = adminReviewSteps(state);
  assert.equal(steps.find((step) => step.id === "profile").available, false);
  assert.throws(
    () =>
      apply(state, {
        type: "adminSetupReview",
        id: "profile",
        expectedRevision: "0",
        checked: true,
      }),
    /needs setup/,
  );
  assert.throws(
    () =>
      apply(state, { type: "adminPreviewReview", expectedSignature: adminReviewSignature(state) }),
    /Review every/,
  );
});
test("checks bind to saved revisions and only affected steps reopen", () => {
  const state = reviewAll(saveAll(restaurantPreviewSeed()));
  assert.ok(adminReviewSteps(state).every((step) => step.reviewed));
  const next = apply(state, {
    type: "adminSetupDraft",
    kind: "profile",
    value: { ...state.adminSetupDrafts.profile.value, outlet: "Proposed outlet" },
    expectedRevision: 1,
  });
  assert.equal(adminReviewSteps(next).find((step) => step.id === "profile").reviewed, false);
  assert.ok(
    adminReviewSteps(next)
      .filter((step) => step.id !== "profile")
      .every((step) => step.reviewed),
  );
  assert.throws(
    () =>
      apply(next, {
        type: "adminSetupReview",
        id: "profile",
        expectedRevision: "1",
        checked: true,
      }),
    /changed/,
  );
});
test("menu ordering and option changes invalidate menu review, elapsed visit data does not", () => {
  const state = reviewAll(saveAll(restaurantPreviewSeed()));
  const before = adminReviewSignature(state);
  const elapsed = {
    ...state,
    tables: state.tables.map((table) => ({ ...table, minutes: table.minutes + 8 })),
  };
  assert.equal(adminReviewSignature(elapsed), before);
  assert.notEqual(
    adminReviewSignature({
      ...state,
      menu: { ...state.menu, items: [...state.menu.items].reverse() },
    }),
    before,
  );
  const record = state.optionGroups["paneer-tikka"];
  const changed = apply(state, {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: record.groups,
    expectedRevision: record.revision,
  });
  assert.equal(adminReviewSteps(changed).find((step) => step.id === "options").reviewed, false);
});
test("preview completion never changes live workflow and stale completion cannot succeed", () => {
  const state = reviewAll(saveAll(restaurantPreviewSeed()));
  const signature = adminReviewSignature(state);
  const done = apply(state, { type: "adminPreviewReview", expectedSignature: signature });
  assert.equal(done.adminPreviewReview, signature);
  assert.equal(done.adminPreviewReviewRevision, 1);
  assert.deepEqual(done.tables, state.tables);
  assert.equal(done.orderingPaused, state.orderingPaused);
  assert.equal(apply(done, { type: "adminPreviewReview", expectedSignature: signature }), done);
  const changed = apply(state, {
    type: "adminSetupDraft",
    kind: "rules",
    value: state.adminSetupDrafts.rules.value,
    expectedRevision: 1,
  });
  assert.throws(
    () => apply(changed, { type: "adminPreviewReview", expectedSignature: signature }),
    /Review every/,
  );
});
test("undo and re-review require a new completion and create a new unseen result revision", () => {
  const state = reviewAll(saveAll(restaurantPreviewSeed()));
  const signature = adminReviewSignature(state);
  const done = apply(state, { type: "adminPreviewReview", expectedSignature: signature });
  const step = adminReviewSteps(done)[0];
  const undone = apply(done, {
    type: "adminSetupReview",
    id: step.id,
    expectedRevision: step.revision,
    checked: false,
  });
  assert.equal(undone.adminPreviewReview, "");
  const checked = apply(undone, {
    type: "adminSetupReview",
    id: step.id,
    expectedRevision: step.revision,
    checked: true,
  });
  const again = apply(checked, { type: "adminPreviewReview", expectedSignature: signature });
  assert.equal(again.adminPreviewReviewRevision, 2);
  assert.notEqual(
    adminActivity(done).find((event) => event.id === "config:preview-review").revision,
    adminActivity(again).find((event) => event.id === "config:preview-review").revision,
  );
});
test("configuration activity has stable revisions and role audience groups", () => {
  const state = saveAll(restaurantPreviewSeed());
  const before = adminActivity(state);
  assert.ok(before.find((event) => event.id === "config:categories").groups.includes("menu"));
  assert.ok(before.find((event) => event.id === "config:profile").groups.includes("setup"));
  assert.deepEqual(
    adminActivity({
      ...state,
      tables: state.tables.map((table) => ({ ...table, minutes: table.minutes + 3 })),
    }),
    before,
  );
});

test("checklist rows map to their actual shared activity resources without changing review state", () => {
  const state = saveAll(restaurantPreviewSeed());
  const steps = adminReviewSteps(state);
  assert.deepEqual(steps.find((step) => step.id === "profile").activityIds, ["config:profile"]);
  assert.ok(
    steps.find((step) => step.id === "menu").activityIds.includes(`menu:${state.menu.items[0].id}`),
  );
  assert.ok(
    steps.find((step) => step.id === "staff").activityIds.includes(`staff:${state.staff[0].id}`),
  );
  assert.ok(steps.every((step) => !step.reviewed));
});
test("configuration drafts and review completion replay across tabs", () => {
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
  for (const kind of ["profile", "categories", "rules", "notifications"])
    a.dispatch({ type: "adminSetupDraft", kind, value: setupValue(kind), expectedRevision: 0 });
  a.dispatch({
    type: "adminBillingDraft",
    settings: a.getSnapshot().billingDraft.settings,
    expectedRevision: 0,
  });
  for (const command of evidence(a.getSnapshot())) a.dispatch(command);
  for (const step of adminReviewSteps(a.getSnapshot()))
    a.dispatch({
      type: "adminSetupReview",
      id: step.id,
      expectedRevision: step.revision,
      checked: true,
    });
  a.dispatch({
    type: "adminPreviewReview",
    expectedSignature: adminReviewSignature(a.getSnapshot()),
  });
  const b = createRestaurantPreviewStore();
  b.connect(storage);
  assert.deepEqual(b.getSnapshot(), a.getSnapshot());
});
