import assert from "node:assert/strict";
import test from "node:test";

import { authDemoPassword } from "../data/static/auth.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { inspectAuthLink, previewSignIn } from "./auth-preview.ts";
import { ownerActivity } from "./owner-activity.ts";
import {
  applyOwnerSetup as apply,
  createOwnerSetup,
  ownerDestination,
  ownerSetupSchema,
  ownerStep,
  validateOwnerMenu,
  validateOwnerRestaurant,
  validateOwnerSignup,
  validateOwnerTables,
} from "./owner-onboarding.ts";
import { createOwnerSetupStore } from "./owner-setup-store.ts";

const ownerId = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
const staffId = "33333333-3333-4333-8333-333333333333";
const token = "demo-44444444-4444-4444-8444-444444444444";
const now = Date.parse("2026-11-11T10:00:00Z");
const profile = {
  country: "IN",
  currency: "INR",
  businessType: "restaurant",
  ownerName: "New Owner",
  email: "owner@example.com",
  name: "My New Restaurant",
  outlet: "Garden Outlet",
  phone: "+91 98765 43210",
  address: "12 Garden Road",
};
const fresh = () => createOwnerSetup(ownerId, " New Owner ", " Owner@Example.COM ");
const withRestaurant = () =>
  apply(apply(fresh(), { type: "emailPreviewConfirmed" }), {
    type: "profileDraft",
    patch: profile,
  });

test("a first-time owner starts with isolated identity and no sample operational data", () => {
  const demo = restaurantPreviewSeed();
  const before = structuredClone(demo);
  const state = fresh();
  assert.equal(state.owner.name, "New Owner");
  assert.equal(state.owner.email, "owner@example.com");
  assert.equal(state.profile.name, "");
  assert.deepEqual(state.menu, []);
  assert.deepEqual(state.tables, []);
  assert.equal(state.staff.length, 1);
  assert.equal(state.staff[0].id, ownerId);
  assert.ok(!JSON.stringify(state).includes("Spice Garden"));
  assert.ok(!("orders" in state) && !("password" in state));
  assert.deepEqual(demo, before);
});

test("signup checks name, email, password length and exact confirmation in field order", () => {
  const errors = validateOwnerSignup("", "broken", "short", "mismatch");
  assert.deepEqual(Object.keys(errors), ["name", "email", "password", "confirmation"]);
  assert.deepEqual(
    validateOwnerSignup("Owner", "owner@example.com", authDemoPassword, authDemoPassword),
    {},
  );
  for (const name of [" ", "a".repeat(81)])
    assert.ok(
      validateOwnerSignup(name, "owner@example.com", authDemoPassword, authDemoPassword).name,
    );
  assert.ok(validateOwnerSignup("Owner", "a@@b.com", authDemoPassword, authDemoPassword).email);
});

test("deep links cannot skip account/email and required restaurant details", () => {
  assert.equal(ownerDestination(null), "/sign-up");
  assert.equal(ownerDestination(fresh()), "/verify-email");
  assert.throws(() => apply(fresh(), { type: "complete" }), /email-verification/);
  assert.throws(
    () => apply(fresh(), { type: "profileDraft", patch: profile }),
    /email-verification/,
  );
  const confirmed = apply(fresh(), { type: "emailPreviewConfirmed" });
  assert.equal(ownerStep(confirmed, "review"), "restaurant");
  assert.throws(() => apply(confirmed, { type: "complete" }), /business name/);
  assert.equal(ownerStep(withRestaurant(), "bogus"), "restaurant");
  assert.equal(ownerStep(withRestaurant(), "review"), "review");
});

test("restaurant, menu and table validation enforces required content and numeric boundaries", () => {
  assert.deepEqual(validateOwnerRestaurant(profile), {});
  assert.ok(validateOwnerRestaurant({ ...profile, phone: "letters" }).phone);
  assert.ok(validateOwnerRestaurant({ ...profile, address: " " }).address);
  assert.deepEqual(validateOwnerMenu({ name: "Soup", category: "Starters", price: "125.50" }), {});
  for (const price of ["", "0", "-1", "1e3", "100001", "1.234", "NaN"])
    assert.ok(validateOwnerMenu({ name: "Soup", category: "Starters", price }).price);
  for (const patch of [
    { count: "0" },
    { count: "101" },
    { count: "1.5" },
    { seats: "0" },
    { seats: "31" },
  ])
    assert.ok(Object.keys(validateOwnerTables({ count: "8", seats: "4", ...patch })).length);
});

test("the complete owner flow retains actual setup and opens a workspace without marking live service", () => {
  let state = withRestaurant();
  state = apply(state, { type: "continue", from: "restaurant" });
  assert.equal(state.step, "menu");
  state = apply(state, {
    type: "menuDraft",
    patch: { name: "Soup", category: "Starters", price: "125.50" },
  });
  state = apply(state, { type: "menuAdd", id: itemId });
  assert.equal(state.menu[0].price, 125.5);
  state = apply(state, { type: "continue", from: "menu" });
  state = apply(state, { type: "tablesDraft", patch: { count: "8", seats: "4" } });
  state = apply(state, { type: "tablesSave" });
  assert.equal(state.tables.length, 8);
  assert.equal(state.tables.at(-1).number, 8);
  state = apply(state, { type: "continue", from: "tables" });
  state = apply(state, {
    type: "staffDraft",
    patch: { name: "Kitchen Person", contact: "chef@example.com", role: "kitchen" },
  });
  state = apply(state, { type: "staffAdd", id: staffId });
  assert.equal(state.staff[1].accessReady, false);
  state = apply(state, { type: "continue", from: "team" });
  state = apply(state, { type: "complete" });
  assert.equal(ownerDestination(state), "/workspace");
  assert.equal(state.completed, true);
  assert.ok(!("live" in state) && !("verified" in state) && !("paid" in state));
});

test("optional steps can be deferred while drafts are preserved and readiness stays incomplete", () => {
  let state = withRestaurant();
  assert.throws(() => apply(state, { type: "continue", from: "menu" }), /Add a menu item/);
  state = apply(state, { type: "menuDraft", patch: { name: "Unfinished soup" } });
  assert.throws(() => apply(state, { type: "continue", from: "menu" }), /Add the item above/);
  state = apply(state, { type: "continue", from: "menu", skip: true });
  state = apply(state, { type: "continue", from: "tables", skip: true });
  state = apply(state, { type: "continue", from: "team", skip: true });
  state = apply(state, { type: "complete" });
  assert.equal(state.menuDraft.name, "Unfinished soup");
  assert.equal(state.menu.length, 0);
  assert.equal(state.tables.length, 0);
  assert.equal(state.staff.length, 1);
});

test("duplicates, owner replacement and staff privilege changes are rejected", () => {
  let state = withRestaurant();
  state = apply(state, {
    type: "staffDraft",
    patch: { name: "Other", contact: "OWNER@EXAMPLE.COM" },
  });
  assert.throws(() => apply(state, { type: "staffAdd", id: staffId }), /another account/);
  state = apply(state, {
    type: "staffDraft",
    patch: { contact: "other@example.com", role: "owner" },
  });
  assert.throws(() => apply(state, { type: "staffAdd", id: staffId }), /owner account is already/i);
  assert.throws(() => apply(state, { type: "staffRemove", id: ownerId }), /Keep your Owner/);
  state = apply(state, { type: "previewActor", id: null });
  assert.throws(
    () => apply(state, { type: "profileDraft", patch: { name: "Overwrite" } }),
    /Owner preview/,
  );
});

test("staff invitation, validation completion and demo entry stay in the owner's restaurant", () => {
  let state = withRestaurant();
  state = apply(state, {
    type: "staffDraft",
    patch: { name: "New Chef", contact: "chef@example.com", role: "kitchen" },
  });
  state = apply(state, { type: "staffAdd", id: staffId });
  assert.throws(
    () => previewSignIn(state.staff, "chef@example.com", authDemoPassword),
    /setup isn’t complete/,
  );
  state = apply(state, {
    type: "authLinkGenerate",
    id: staffId,
    token,
    kind: "invite",
    expectedRevision: 1,
    at: now,
  });
  assert.equal(inspectAuthLink(restaurantPreviewSeed(), token, "invite", now).issue, "invalid");
  state = apply(state, { type: "authLinkComplete", token, kind: "invite", at: now + 1 });
  const staff = previewSignIn(state.staff, "chef@example.com", authDemoPassword);
  assert.equal(staff.role, "kitchen");
  state = apply(state, { type: "previewActor", id: staff.id });
  assert.throws(() => apply(state, { type: "staffRemove", id: ownerId }), /Owner preview/);
  assert.throws(
    () =>
      apply(state, {
        type: "authLinkGenerate",
        id: staffId,
        token: `demo-${ownerId}`,
        kind: "invite",
        expectedRevision: staff.revision,
        at: now + 2,
      }),
    /Owner preview/,
  );
});

test("saved setup resumes across refreshes and stale tabs cannot overwrite a newer action", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const a = createOwnerSetupStore();
  a.connect(storage);
  a.start(ownerId, "Owner", "owner@example.com");
  const b = createOwnerSetupStore();
  b.connect(storage);
  assert.deepEqual(a.getSnapshot(), b.getSnapshot());
  assert.throws(() => b.start(itemId, "Another", "other@example.com"), /already saved/);
  a.dispatch({ type: "emailPreviewConfirmed" }, 0);
  assert.throws(() => b.dispatch({ type: "profileDraft", patch: profile }, 0), /another tab/);
  b.refresh();
  b.dispatch({ type: "profileDraft", patch: profile }, 1);
  a.refresh();
  assert.deepEqual(a.getSnapshot(), b.getSnapshot());
  const reload = createOwnerSetupStore();
  reload.connect(storage);
  assert.equal(ownerDestination(reload.getSnapshot()), "/onboarding?step=restaurant");
  assert.ok(![...values.values()].join("").includes(authDemoPassword));
  assert.throws(() => a.dispatch({ type: "profileDraft", patch: { password: authDemoPassword } }));
});

test("blocked and corrupt storage preserve a usable tab-only setup without overwriting saved data", () => {
  const blocked = createOwnerSetupStore();
  blocked.connect({
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("full");
    },
  });
  blocked.start(ownerId, "Owner", "owner@example.com");
  blocked.dispatch({ type: "emailPreviewConfirmed" });
  assert.match(blocked.getStorageIssue(), /tab/);
  assert.equal(blocked.getSnapshot().emailStep, "preview-confirmed");
  let saved = '{"bad":"data"}';
  const corrupt = createOwnerSetupStore();
  corrupt.connect({
    getItem: () => saved,
    setItem: (_, value) => {
      saved = value;
    },
  });
  corrupt.start(ownerId, "Owner", "owner@example.com");
  assert.equal(saved, '{"bad":"data"}');
  assert.equal(
    ownerSetupSchema.safeParse({ ...corrupt.getSnapshot(), password: "secret" }).success,
    false,
  );
});

test("owner team activity tracks account completion without renewing for draft edits or ordinary reads", () => {
  let state = withRestaurant();
  state = apply(state, {
    type: "staffDraft",
    patch: { name: "New Chef", contact: "chef@example.com", role: "kitchen" },
  });
  state = apply(state, { type: "staffAdd", id: staffId });
  const before = ownerActivity(state);
  const drafted = apply(state, { type: "menuDraft", patch: { name: "Draft" } });
  assert.deepEqual(ownerActivity(drafted), before);
  const generated = apply(drafted, {
    type: "authLinkGenerate",
    id: staffId,
    token,
    kind: "invite",
    expectedRevision: 1,
    at: now,
  });
  assert.notDeepEqual(ownerActivity(generated), before);
  inspectAuthLink(generated, token, "invite", now + 1000);
  assert.deepEqual(ownerActivity(generated), ownerActivity(structuredClone(generated)));
  const completed = apply(generated, {
    type: "authLinkComplete",
    token,
    kind: "invite",
    at: now + 1000,
  });
  assert.notDeepEqual(ownerActivity(completed), ownerActivity(generated));
});

test("earlier owner setup records resume without losing identity, drafts or progress", () => {
  const previous = apply(withRestaurant(), {
    type: "menuDraft",
    patch: { name: "Saved soup", category: "Starters" },
  });
  delete previous.previewActorId;
  const store = createOwnerSetupStore();
  store.connect({ getItem: () => JSON.stringify(previous), setItem() {} });
  assert.equal(store.getStorageIssue(), "");
  assert.equal(store.getSnapshot().previewActorId, ownerId);
  assert.equal(store.getSnapshot().profile.name, profile.name);
  assert.equal(store.getSnapshot().menuDraft.name, "Saved soup");
  assert.equal(store.getSnapshot().revision, previous.revision);
});

test("saved owner setup accepts multi-duty staff and links while retaining earlier records", () => {
  let state = withRestaurant();
  state = apply(state, {
    type: "staffDraft",
    patch: {
      name: "Service Person",
      contact: "service@example.com",
      role: "floor",
      responsibilities: ["floor", "cashier"],
    },
  });
  state = apply(state, { type: "staffAdd", id: staffId });
  state = apply(state, {
    type: "authLinkGenerate",
    id: staffId,
    token,
    kind: "invite",
    expectedRevision: 1,
    at: now,
  });
  const parsed = ownerSetupSchema.safeParse(JSON.parse(JSON.stringify(state)));
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data.staff[1].responsibilities, ["floor", "cashier"]);
  assert.deepEqual(parsed.data.authLinks[staffId].responsibilities, ["floor", "cashier"]);
  const old = structuredClone(state);
  delete old.staff[1].responsibilities;
  delete old.authLinks[staffId].responsibilities;
  assert.equal(ownerSetupSchema.safeParse(old).success, true);
});
