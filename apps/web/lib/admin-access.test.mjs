import assert from "node:assert/strict";
import test from "node:test";

import QRCode from "qrcode";

import { adminStaffOutlet, emptyAdminStaffDraft } from "../data/static/admin-staff.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import {
  effectiveStaffResponsibilities,
  staffContactKey,
  tablePrintSelection,
  validateStaffDraft,
} from "./admin-access.ts";
import { adminActivity } from "./admin-activity.ts";
import { tableQrPath } from "./admin-setup.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

const newStaff = (patch = {}) => ({
  ...emptyAdminStaffDraft,
  id: "new-person",
  name: "Test Person",
  contact: "person@example.com",
  ...patch,
});
const createTable = (state, patch = {}) =>
  apply(state, {
    type: "adminTable",
    number: 50,
    seats: 4,
    area: "Outdoor",
    name: "Garden table",
    internalLabel: "Garden 1",
    enabled: true,
    create: true,
    expectedRevision: 0,
    ...patch,
  });

test("individual staff validation checks names, email/phone, role and outlet", () => {
  assert.deepEqual(validateStaffDraft(newStaff()), {});
  assert.deepEqual(validateStaffDraft(newStaff({ contact: "+91 (98765) 43210" })), {});
  for (const patch of [
    { name: " " },
    { name: "A".repeat(81) },
    { contact: "broken@" },
    { contact: "abc12345678" },
    { contact: "123" },
    { role: "invented" },
    { outlet: "other" },
  ])
    assert.ok(Object.keys(validateStaffDraft(newStaff(patch))).length);
  assert.equal(staffContactKey(" Person@Example.COM "), "person@example.com");
  assert.equal(staffContactKey("+91 (98765) 43210"), "919876543210");
});

test("staff save rejects duplicate contacts including normalized phone/email", () => {
  const state = restaurantPreviewSeed();
  assert.throws(
    () =>
      apply(state, {
        type: "adminStaffSave",
        draft: newStaff({ contact: "RIYA@EXAMPLE.COM" }),
        expectedRevision: 0,
      }),
    /another account/,
  );
  const next = apply(state, {
    type: "adminStaffSave",
    draft: newStaff({ contact: "+91 (98765) 43210" }),
    expectedRevision: 0,
  });
  assert.throws(
    () =>
      apply(next, {
        type: "adminStaffSave",
        draft: newStaff({ id: "other", contact: "919876543210" }),
        expectedRevision: 0,
      }),
    /another account/,
  );
});

test("combined service duties preserve primary responsibilities and reject malformed grants", () => {
  assert.deepEqual(effectiveStaffResponsibilities({ role: "owner" }), [
    "kitchen",
    "floor",
    "cashier",
  ]);
  assert.deepEqual(effectiveStaffResponsibilities({ role: "manager" }), ["floor", "cashier"]);
  assert.deepEqual(effectiveStaffResponsibilities({ role: "floor" }), ["floor"]);
  for (const responsibilities of [["admin"], ["floor", "floor"], ["cashier"], null, "floor"]) {
    assert.ok(validateStaffDraft(newStaff({ responsibilities })).responsibilities);
  }
  assert.ok(
    validateStaffDraft(newStaff({ role: "owner", responsibilities: ["floor"] })).responsibilities,
  );
  const responsibilities = ["cashier", "floor"];
  const state = restaurantPreviewSeed();
  const created = apply(state, {
    type: "adminStaffSave",
    draft: newStaff({ responsibilities }),
    expectedRevision: 0,
  });
  assert.deepEqual(created.staff.at(-1).responsibilities, ["floor", "cashier"]);
  responsibilities.push("kitchen");
  assert.deepEqual(created.staff.at(-1).responsibilities, ["floor", "cashier"]);
  assert.deepEqual(created.orders, state.orders);
  assert.deepEqual(created.cashier, state.cashier);
});

test("changing service duties revokes pending access links while reordered duties preserve them", () => {
  let state = restaurantPreviewSeed();
  const token = "demo-99999999-9999-4999-8999-999999999999";
  state = apply(state, {
    type: "authLinkGenerate",
    id: "riya-floor",
    token,
    kind: "invite",
    expectedRevision: 1,
    at: Date.parse("2026-11-12T10:00:00Z"),
  });
  let member = state.staff.find((entry) => entry.id === "riya-floor");
  state = apply(state, {
    type: "adminStaffSave",
    draft: { ...member, responsibilities: ["floor", "cashier"] },
    expectedRevision: member.revision,
  });
  assert.equal(state.authLinks[member.id].status, "revoked");
  member = state.staff.find((entry) => entry.id === member.id);
  state = apply(state, {
    type: "authLinkGenerate",
    id: member.id,
    token: "demo-88888888-8888-4888-8888-888888888888",
    kind: "invite",
    expectedRevision: member.revision,
    at: Date.parse("2026-11-12T10:01:00Z"),
  });
  member = state.staff.find((entry) => entry.id === member.id);
  state = apply(state, {
    type: "adminStaffSave",
    draft: { ...member, responsibilities: ["cashier", "floor"] },
    expectedRevision: member.revision,
  });
  assert.equal(state.authLinks[member.id].status, "pending");
  assert.deepEqual(state.authLinks[member.id].responsibilities, ["floor", "cashier"]);
});

test("staff saves preserve service data and reject stale or repeated account creation", () => {
  const state = restaurantPreviewSeed();
  const command = {
    type: "adminStaffSave",
    draft: newStaff({ name: "  Test Person  " }),
    expectedRevision: 0,
  };
  const next = apply(state, command);
  assert.equal(next.staff.at(-1).name, "Test Person");
  assert.equal(next.staff.at(-1).revision, 1);
  for (const field of ["tables", "orders", "menu", "cashier", "pendingCheckouts"])
    assert.deepEqual(next[field], state[field]);
  assert.throws(() => apply(next, command), /changed/);
  const updated = apply(next, {
    type: "adminStaffSave",
    draft: newStaff({ role: "cashier", active: false }),
    expectedRevision: 1,
  });
  assert.equal(updated.staff.at(-1).active, false);
  assert.equal(updated.staff.at(-1).role, "cashier");
  assert.throws(() => apply(updated, { ...command, expectedRevision: 1 }), /changed/);
});

test("the current owner cannot deactivate or demote themselves", () => {
  const state = restaurantPreviewSeed();
  const owner = state.staff[0];
  for (const patch of [{ active: false }, { role: "floor" }])
    assert.throws(
      () =>
        apply(state, {
          type: "adminStaffSave",
          draft: { ...owner, ...patch },
          expectedRevision: 1,
        }),
      /current Owner/,
    );
  assert.doesNotThrow(() =>
    apply(state, {
      type: "adminStaffSave",
      draft: { ...owner, name: "Aarav P." },
      expectedRevision: 1,
    }),
  );
});

test("setup requests are preview revisions, blocked when inactive or stale", () => {
  const state = restaurantPreviewSeed();
  const next = apply(state, { type: "adminStaffSetup", id: "riya-floor", expectedRevision: 1 });
  const member = next.staff.find((entry) => entry.id === "riya-floor");
  assert.equal(member.setupRequests, 1);
  assert.equal(member.revision, 2);
  assert.ok(!("password" in member) && !("token" in member));
  assert.throws(
    () => apply(next, { type: "adminStaffSetup", id: member.id, expectedRevision: 1 }),
    /changed/,
  );
  assert.throws(
    () => apply(state, { type: "adminStaffSetup", id: "dev-floor", expectedRevision: 1 }),
    /Activate/,
  );
  assert.deepEqual(next.orders, state.orders);
});

test("table rename, labels and disabling keep QR identity and active service intact", () => {
  const state = restaurantPreviewSeed();
  const before = state.tables.find((entry) => entry.number === 7);
  const next = apply(state, {
    type: "adminTable",
    number: 7,
    seats: 4,
    area: "Window",
    name: "Window table",
    internalLabel: "Window 1",
    enabled: false,
    create: false,
    expectedRevision: 0,
  });
  const after = next.tables.find((entry) => entry.number === 7);
  assert.equal(after.number, before.number);
  assert.equal(after.visitId, before.visitId);
  assert.equal(after.guests, before.guests);
  assert.equal(after.note, before.note);
  assert.equal(after.enabled, false);
  assert.equal(tableQrPath(after.number), tableQrPath(before.number));
  assert.deepEqual(next.orders, state.orders);
  assert.deepEqual(next.cashier, state.cashier);
  const delivered = apply(next, { type: "delivery", id: "R-202", from: "Ready", at: 123 });
  assert.equal(delivered.orders.find((order) => order.id === "R-202").status, "Picked up");
});

test("disabled free tables reject new visits until explicitly re-enabled", () => {
  const initial = createTable(restaurantPreviewSeed(), { enabled: false });
  const start = { type: "startVisit", table: 50, guests: 2, visitId: "V-NEW" };
  assert.throws(() => apply(initial, start), /not available/);
  const enabled = apply(initial, {
    type: "adminTable",
    number: 50,
    seats: 4,
    area: "Outdoor",
    enabled: true,
    create: false,
    expectedRevision: 1,
  });
  assert.equal(apply(enabled, start).tables.find((entry) => entry.number === 50).visitId, "V-NEW");
  assert.throws(() => apply(enabled, { ...start, guests: 1.5 }), /not available/);
});

test("table details validate length/status and stale setup saves", () => {
  const state = restaurantPreviewSeed();
  for (const patch of [
    { name: "" },
    { name: "x".repeat(61) },
    { internalLabel: "x".repeat(61) },
    { enabled: "yes" },
  ])
    assert.throws(() => createTable(state, patch));
  const next = createTable(state);
  assert.throws(
    () =>
      apply(next, {
        type: "adminTable",
        number: 50,
        seats: 4,
        area: "Outdoor",
        name: "Stale",
        create: false,
        expectedRevision: 0,
      }),
    /changed/,
  );
});

test("deletion blocks active visits, unsettled bills and outstanding service work", () => {
  const initial = restaurantPreviewSeed();
  assert.throws(
    () => apply(initial, { type: "adminTableRemove", number: 7, expectedRevision: 0 }),
    /active visit/,
  );
  for (const state of [
    {
      ...createTable(initial),
      tables: createTable(initial).tables.map((entry) =>
        entry.number === 50 ? { ...entry, bill: "settling" } : entry,
      ),
    },
    {
      ...createTable(initial),
      orders: [...initial.orders, { id: "O", table: 50, status: "Accepted" }],
    },
    {
      ...createTable(initial),
      requests: [...initial.requests, { id: "S", table: 50, completed: false }],
    },
    { ...createTable(initial), tokens: [...initial.tokens, { id: "T", table: 50 }] },
  ])
    assert.throws(() =>
      apply(state, { type: "adminTableRemove", number: 50, expectedRevision: 1 }),
    );
});

test("removed tables reserve identity, preserve history and restore disabled", () => {
  const state = createTable(restaurantPreviewSeed());
  const removed = apply(state, { type: "adminTableRemove", number: 50, expectedRevision: 1 });
  assert.ok(!removed.tables.some((entry) => entry.number === 50));
  assert.equal(removed.removedTables[50].name, "Garden table");
  assert.throws(() => createTable(removed), /Restore/);
  assert.deepEqual(removed.orders, state.orders);
  assert.deepEqual(removed.history, state.history);
  assert.throws(
    () => apply(removed, { type: "adminTableRestore", number: 50, expectedRevision: 1 }),
    /changed/,
  );
  const restored = apply(removed, { type: "adminTableRestore", number: 50, expectedRevision: 2 });
  assert.equal(restored.tables.find((entry) => entry.number === 50).enabled, false);
  assert.equal(restored.tables.find((entry) => entry.number === 50).setupRevision, 3);
  assert.ok(!restored.removedTables[50]);
});

test("selected QR printing cannot turn invalid selections into print all", () => {
  assert.equal(tablePrintSelection(undefined, undefined), undefined);
  assert.deepEqual(tablePrintSelection("7", undefined), [7]);
  assert.deepEqual(tablePrintSelection(undefined, "7,12,7"), [7, 12]);
  for (const value of ["", "abc", "1,", "0", "1000", ["7", "8"]])
    assert.deepEqual(tablePrintSelection(undefined, value), [-1]);
});

test("restoring cannot exceed capacity and a rejected restore retains the original identity", () => {
  const state = createTable(restaurantPreviewSeed());
  const removed = apply(state, { type: "adminTableRemove", number: 50, expectedRevision: 1 });
  const template = removed.removedTables[50];
  const full = {
    ...removed,
    tables: Array.from({ length: 101 }, (_, index) => index + 1)
      .filter((number) => number !== 50)
      .map((number) => ({ ...template, number })),
  };
  assert.equal(full.tables.length, 100);
  assert.throws(
    () => apply(full, { type: "adminTableRestore", number: 50, expectedRevision: 2 }),
    /100 tables/,
  );
  assert.equal(full.removedTables[50].name, "Garden table");
  assert.equal(full.tables.length, 100);
});

test("SVG download uses the same permanent preview URL without visit data", async () => {
  const url = new URL(tableQrPath(7), "http://localhost:3000").href;
  const svg = await QRCode.toString(url, { type: "svg", margin: 4, errorCorrectionLevel: "M" });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(!url.includes("V-") && !url.includes("?"));
});

test("staff and table activity revisions change only for explicit configuration commands", () => {
  const state = createTable(restaurantPreviewSeed());
  const staffBefore = adminActivity(state).find((event) => event.id === "staff:riya-floor");
  const after = apply(state, { type: "adminStaffSetup", id: "riya-floor", expectedRevision: 1 });
  assert.notEqual(
    adminActivity(after).find((event) => event.id === staffBefore.id).revision,
    staffBefore.revision,
  );
  assert.deepEqual(
    adminActivity({
      ...after,
      tables: after.tables.map((entry) => ({ ...entry, minutes: entry.minutes + 5 })),
    }),
    adminActivity(after),
  );
  const removed = apply(after, { type: "adminTableRemove", number: 50, expectedRevision: 1 });
  assert.equal(adminActivity(removed).find((event) => event.id === "table-setup:50").revision, "2");
});

test("staff and table commands replay across tabs without losing unrelated operations", () => {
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
  a.dispatch({
    type: "adminStaffSave",
    draft: newStaff({ outlet: adminStaffOutlet }),
    expectedRevision: 0,
  });
  b.dispatch({
    type: "adminTable",
    number: 50,
    seats: 4,
    area: "Outdoor",
    name: "Garden table",
    enabled: false,
    create: true,
    expectedRevision: 0,
  });
  a.refresh();
  assert.equal(a.getSnapshot().staff.at(-1).name, "Test Person");
  assert.equal(a.getSnapshot().tables.find((entry) => entry.number === 50).enabled, false);
  assert.deepEqual(a.getSnapshot(), b.getSnapshot());
  const c = createRestaurantPreviewStore();
  c.connect(storage);
  assert.deepEqual(c.getSnapshot(), a.getSnapshot());
});
