import assert from "node:assert/strict";
import test from "node:test";

import { adminStaffSeed, emptyAdminStaffDraft } from "../data/static/admin-staff.ts";
import { authDemoPassword } from "../data/static/auth.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { validateStaffDraft } from "./admin-access.ts";
import { adminActivity } from "./admin-activity.ts";
import {
  authLinkPath,
  inspectAuthLink,
  previewSignIn,
  validateAuthContact,
  validatePasswordSetup,
  validateSignIn,
} from "./auth-preview.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

const at = Date.parse("2026-11-11T10:00:00Z");
const token = "demo-11111111-1111-4111-8111-111111111111";
const otherToken = "demo-22222222-2222-4222-8222-222222222222";
function generate(state = restaurantPreviewSeed(), patch = {}) {
  return apply(state, {
    type: "authLinkGenerate",
    id: "riya-floor",
    token,
    kind: "invite",
    expectedRevision: 1,
    at,
    ...patch,
  });
}

test("contact and password validation rejects empty, malformed and oversized values", () => {
  for (const value of ["", "bad@", "a@@b.com", "1234", "letters12345678", "x".repeat(121)])
    assert.ok(validateAuthContact(value));
  assert.equal(validateAuthContact(" person@example.com "), undefined);
  assert.equal(validateAuthContact("+91 (98765) 43210"), undefined);
  assert.match(
    validateStaffDraft(
      { ...emptyAdminStaffDraft, name: "Other person", contact: " RIYA@EXAMPLE.COM " },
      adminStaffSeed,
    ).contact,
    /another account/,
  );
  assert.deepEqual(Object.keys(validateSignIn("", "")), ["contact", "password"]);
  assert.ok(validateSignIn("aarav@example.com", "a".repeat(129)).password);
  for (const value of ["", "short123", "letterswithoutdigits", "123456789012", "a1".repeat(65)])
    assert.ok(validatePasswordSetup(value, value).password);
  assert.ok(validatePasswordSetup(authDemoPassword, "different").confirmation);
  assert.ok(validatePasswordSetup(authDemoPassword, "").confirmation);
  assert.deepEqual(validatePasswordSetup("long pass phrase 1234", "long pass phrase 1234"), {});
});

test("demo sign-in checks credentials, normalizes contacts, and rejects inactive or unfinished accounts", () => {
  assert.equal(
    previewSignIn(adminStaffSeed, " AARAV@EXAMPLE.COM ", authDemoPassword).role,
    "owner",
  );
  for (const [contact, password] of [
    ["nobody@example.com", authDemoPassword],
    ["aarav@example.com", "wrong"],
  ])
    assert.throws(() => previewSignIn(adminStaffSeed, contact, password), /isn’t correct/);
  assert.throws(
    () => previewSignIn(adminStaffSeed, "dev@example.com", authDemoPassword),
    /inactive/,
  );
  assert.throws(
    () =>
      previewSignIn(
        [{ ...adminStaffSeed[2], accessReady: false }],
        "riya@example.com",
        authDemoPassword,
      ),
    /setup isn’t complete/,
  );
  const phones = [{ ...adminStaffSeed[2], contact: "+91 (98765) 43210" }];
  assert.equal(previewSignIn(phones, "919876543210", authDemoPassword).id, "riya-floor");
});

test("admin links retain assigned identity, expire exactly at the boundary and reject the wrong purpose", () => {
  const state = generate();
  const { link, member, issue } = inspectAuthLink(state, token, "invite", at);
  assert.equal(issue, undefined);
  assert.equal(member.role, "floor");
  assert.equal(link.contact, "riya@example.com");
  assert.equal(link.expiresAt - at, 24 * 60 * 60_000);
  assert.equal(inspectAuthLink(state, token, "invite", link.expiresAt - 1).issue, undefined);
  assert.equal(inspectAuthLink(state, token, "invite", link.expiresAt).issue, "expired");
  assert.equal(inspectAuthLink(state, "", "invite", at).issue, "missing");
  assert.equal(inspectAuthLink(state, otherToken, "invite", at).issue, "invalid");
  assert.equal(inspectAuthLink(state, token, "reset", at).issue, "invalid");
  assert.ok(authLinkPath(link).startsWith("/accept-invite?token=demo-"));
  assert.ok(!authLinkPath(link).includes("riya@"));
});

test("new staff must complete a single-use setup link before demo sign-in", () => {
  let state = restaurantPreviewSeed();
  state = apply(state, {
    type: "adminStaffSave",
    draft: {
      ...emptyAdminStaffDraft,
      id: "new-staff",
      name: "New Staff",
      contact: "new@example.com",
    },
    expectedRevision: 0,
  });
  assert.equal(state.staff.at(-1).accessReady, false);
  assert.throws(
    () => generate(state, { id: "new-staff", kind: "reset" }),
    /Complete account setup/,
  );
  state = generate(state, { id: "new-staff" });
  const completed = apply(state, { type: "authLinkComplete", token, kind: "invite", at: at + 1 });
  assert.equal(completed.staff.at(-1).accessReady, true);
  assert.equal(inspectAuthLink(completed, token, "invite", at + 2).issue, "used");
  assert.throws(
    () => apply(completed, { type: "authLinkComplete", token, kind: "invite", at: at + 2 }),
    /no longer available/,
  );
  assert.equal(previewSignIn(completed.staff, "new@example.com", authDemoPassword).role, "floor");
  assert.equal(completed.staff.at(-1).role, "floor");
});

test("replacing and revoking links prevents older, stale or duplicate actions", () => {
  const first = generate();
  const replaced = generate(first, { token: otherToken, expectedRevision: 2 });
  assert.equal(inspectAuthLink(replaced, token, "invite", at).issue, "invalid");
  assert.equal(inspectAuthLink(replaced, otherToken, "invite", at).issue, undefined);
  assert.throws(() => generate(first), /changed/);
  assert.throws(() => generate(first, { expectedRevision: 2 }), /identity is invalid/);
  assert.throws(
    () => apply(replaced, { type: "authLinkRevoke", id: "riya-floor", token, expectedRevision: 3 }),
    /changed/,
  );
  const revoked = apply(replaced, {
    type: "authLinkRevoke",
    id: "riya-floor",
    token: otherToken,
    expectedRevision: 3,
  });
  assert.equal(inspectAuthLink(revoked, otherToken, "invite", at).issue, "revoked");
  assert.throws(
    () => apply(revoked, { type: "authLinkComplete", token: otherToken, kind: "invite", at }),
    /no longer available/,
  );
});

test("access changes revoke pending links, including deactivate then reactivate", () => {
  for (const patch of [
    { active: false },
    { role: "cashier" },
    { contact: "new-riya@example.com" },
  ]) {
    const state = generate();
    const member = state.staff.find((entry) => entry.id === "riya-floor");
    const saved = apply(state, {
      type: "adminStaffSave",
      draft: { ...member, ...patch },
      expectedRevision: member.revision,
    });
    assert.equal(saved.authLinks[member.id].status, "revoked");
    assert.ok(inspectAuthLink(saved, token, "invite", at).issue);
    if (patch.active === false) {
      const inactive = saved.staff.find((entry) => entry.id === member.id);
      const active = apply(saved, {
        type: "adminStaffSave",
        draft: { ...inactive, active: true },
        expectedRevision: inactive.revision,
      });
      assert.equal(inspectAuthLink(active, token, "invite", at).issue, "revoked");
    }
  }
  assert.throws(() => generate(restaurantPreviewSeed(), { id: "dev-floor" }), /Activate/);
});

test("reset links use a short lifetime, are single-use and do not affect service data", () => {
  const initial = restaurantPreviewSeed();
  const state = generate(initial, { kind: "reset" });
  assert.equal(state.authLinks["riya-floor"].expiresAt, at + 30 * 60_000);
  assert.ok(authLinkPath(state.authLinks["riya-floor"]).startsWith("/reset-password?token="));
  assert.throws(
    () => apply(state, { type: "authLinkComplete", token, kind: "reset", at: at + 30 * 60_000 }),
    /no longer available/,
  );
  const next = apply(state, { type: "authLinkComplete", token, kind: "reset", at: at + 1 });
  assert.equal(inspectAuthLink(next, token, "reset", at + 2).issue, "used");
  for (const key of ["tables", "orders", "cashier", "requests", "history", "menu"])
    assert.deepEqual(next[key], initial[key]);
});

test("link actions persist across tabs and reloads without storing passwords or authentication sessions", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const admin = createRestaurantPreviewStore();
  admin.connect(storage);
  const staff = createRestaurantPreviewStore();
  staff.connect(storage);
  admin.dispatch({
    type: "authLinkGenerate",
    id: "riya-floor",
    token,
    kind: "invite",
    expectedRevision: 1,
    at,
  });
  staff.refresh();
  staff.dispatch({ type: "authLinkComplete", token, kind: "invite", at: at + 1 });
  admin.refresh();
  const reload = createRestaurantPreviewStore();
  reload.connect(storage);
  assert.deepEqual(admin.getSnapshot(), staff.getSnapshot());
  assert.deepEqual(reload.getSnapshot(), admin.getSnapshot());
  const journal = [...values.values()].join("");
  assert.ok(!journal.includes(authDemoPassword));
  assert.ok(!/password|credential|sessionCookie/i.test(journal));
  assert.equal(inspectAuthLink(reload.getSnapshot(), token, "invite", at + 2).issue, "used");
});

test("unseen staff activity reflects link changes but never clocks or inspection", () => {
  const initial = restaurantPreviewSeed();
  const state = generate(initial);
  const before = adminActivity(initial).find((entry) => entry.id === "staff:riya-floor");
  const after = adminActivity(state).find((entry) => entry.id === before.id);
  assert.notEqual(before.revision, after.revision);
  inspectAuthLink(state, token, "invite", at + 60_000);
  assert.deepEqual(adminActivity(state), adminActivity(structuredClone(state)));
});

test("storage refusal leaves setup usable within the active preview session", () => {
  const store = createRestaurantPreviewStore();
  store.connect({
    get length() {
      throw new Error("blocked");
    },
    key() {
      return null;
    },
    getItem() {
      return null;
    },
    setItem() {
      throw new Error("full");
    },
  });
  store.dispatch({
    type: "authLinkGenerate",
    id: "riya-floor",
    token,
    kind: "invite",
    expectedRevision: 1,
    at,
  });
  assert.equal(inspectAuthLink(store.getSnapshot(), token, "invite", at).issue, undefined);
  store.dispatch({ type: "authLinkComplete", token, kind: "invite", at: at + 1 });
  assert.equal(inspectAuthLink(store.getSnapshot(), token, "invite", at + 2).issue, "used");
});
