import assert from "node:assert/strict";
import test from "node:test";

import { adminStaffSeed } from "../data/static/admin-staff.ts";

import {
  defaultResponsibilities,
  defaultWorkspaceView,
  serviceAccess,
  serviceWorkspaceDestination,
  serviceWorkspaceScope,
} from "./service-workspace.ts";
import { createServiceWorkspaceStore } from "./service-workspace-store.ts";

const audience = {
  environment: "preview",
  restaurantId: "spice-garden",
  userId: "riya-floor",
  role: "floor",
  outletId: "main-outlet",
};

test("workspace destinations retain the chosen person and each dedicated role home", () => {
  const homes = {
    owner: "/admin",
    manager: "/admin",
    floor: "/floor-staff",
    kitchen: "/kitchen",
    cashier: "/cashier",
  };
  for (const role of Object.keys(homes)) {
    const member = { id: "person/a?b=c", role };
    assert.equal(
      serviceWorkspaceDestination(member, "combined"),
      "/service?staff=person%2Fa%3Fb%3Dc",
    );
    assert.equal(
      serviceWorkspaceDestination(member, "dedicated"),
      `${homes[role]}?staff=person%2Fa%3Fb%3Dc`,
    );
  }
});

function memoryStorage() {
  const records = new Map();
  return {
    records,
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

test("service access follows assigned responsibilities independently of workspace layout", () => {
  const floor = adminStaffSeed.find((member) => member.role === "floor" && member.active);
  assert.deepEqual(defaultResponsibilities("owner"), ["kitchen", "floor", "cashier"]);
  assert.deepEqual(defaultResponsibilities("manager"), ["floor", "cashier"]);
  assert.deepEqual(defaultResponsibilities("kitchen"), ["kitchen"]);
  assert.deepEqual(defaultResponsibilities("floor"), ["floor"]);
  assert.deepEqual(defaultResponsibilities("cashier"), ["cashier"]);
  assert.equal(defaultWorkspaceView("owner"), "combined");
  assert.equal(defaultWorkspaceView("floor"), "dedicated");
  const access = serviceAccess(floor);
  assert.equal(access.floor, true);
  assert.equal(access.cashier, false);
  assert.equal(access.kitchen, false);
  assert.equal(access.manage, false);
  assert.equal(access.canUseService, true);
  const sharedDuties = serviceAccess({ ...floor, responsibilities: ["floor", "cashier"] });
  assert.equal(sharedDuties.floor, true);
  assert.equal(sharedDuties.cashier, true);
  assert.equal(sharedDuties.kitchen, false);
  assert.equal(sharedDuties.manage, false);

  const storage = memoryStorage();
  const preferences = createServiceWorkspaceStore(serviceWorkspaceScope(audience), "dedicated");
  preferences.connect(storage);
  preferences.setView("combined");
  assert.deepEqual(serviceAccess(floor), access);
  preferences.setView("dedicated");
  assert.deepEqual(serviceAccess(floor), access);
});

test("inactive, unfinished and absent accounts cannot gain service access", () => {
  const owner = adminStaffSeed.find((member) => member.role === "owner");
  assert.deepEqual(serviceAccess({ ...owner, responsibilities: [] }).responsibilities, [
    "kitchen",
    "floor",
    "cashier",
  ]);
  for (const member of [
    null,
    undefined,
    { ...owner, active: false },
    { ...owner, accessReady: false },
  ]) {
    const access = serviceAccess(member);
    assert.deepEqual(access.responsibilities, []);
    assert.equal(access.canUseService, false);
    assert.equal(access.manage, false);
    assert.equal(access.cashier || access.kitchen || access.floor, false);
  }
});

test("workspace choice survives refresh and changes sync without touching other audiences", () => {
  const storage = memoryStorage();
  const scope = serviceWorkspaceScope(audience);
  const first = createServiceWorkspaceStore(scope, "dedicated");
  first.connect(storage);
  first.setView("combined");
  const second = createServiceWorkspaceStore(scope, "dedicated");
  second.connect(storage);
  assert.equal(second.getSnapshot().view, "combined");
  second.setView("dedicated");
  first.refresh();
  assert.equal(first.getSnapshot().view, "dedicated");
  for (const patch of [
    { environment: "live" },
    { restaurantId: "other-restaurant" },
    { userId: "another-person" },
    { role: "cashier" },
    { outletId: "other-outlet" },
  ]) {
    const other = createServiceWorkspaceStore(serviceWorkspaceScope({ ...audience, ...patch }));
    other.connect(storage);
    assert.equal(other.getSnapshot().view, "combined");
  }
  assert.throws(() => serviceWorkspaceScope({ ...audience, userId: " " }), /person/);
  assert.notEqual(
    serviceWorkspaceScope({ ...audience, restaurantId: "a:b", userId: "c" }),
    serviceWorkspaceScope({ ...audience, restaurantId: "a", userId: "b:c" }),
  );
});

test("blocked, full and corrupt storage preserve a usable tab-only workspace choice", () => {
  const scope = serviceWorkspaceScope(audience);
  for (const storage of [
    undefined,
    {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    },
    {
      getItem: () => null,
      setItem() {
        throw new Error("full");
      },
    },
  ]) {
    const store = createServiceWorkspaceStore(scope, "dedicated");
    store.connect(storage);
    store.setView("combined");
    store.refresh();
    assert.equal(store.getSnapshot().view, "combined");
    assert.equal(store.getSnapshot().ready, true);
    assert.ok(store.getSnapshot().storageIssue);
  }
  for (const corruptValue of [JSON.stringify({ view: "invalid" }), "{broken-json"]) {
    const corrupt = memoryStorage();
    const original = createServiceWorkspaceStore(scope, "dedicated");
    original.connect(corrupt);
    original.setView("combined");
    const key = [...corrupt.records.keys()][0];
    corrupt.setItem(key, corruptValue);
    const recovered = createServiceWorkspaceStore(scope, "dedicated");
    recovered.connect(corrupt);
    assert.equal(recovered.getSnapshot().view, "dedicated");
    assert.ok(recovered.getSnapshot().storageIssue);
    recovered.setView("combined");
    assert.equal(recovered.getSnapshot().storageIssue, "");
    assert.deepEqual(JSON.parse(corrupt.getItem(key)), { view: "combined" });
    assert.throws(() => recovered.setView("owner"), /Choose/);
  }
});

test("preference hydration emits only actual changes and preserves a stable server snapshot", () => {
  const store = createServiceWorkspaceStore(serviceWorkspaceScope(audience), "dedicated");
  const server = store.getServerSnapshot();
  let emitted = 0;
  const unsubscribe = store.subscribe(() => emitted++);
  store.connect(memoryStorage());
  const hydrated = store.getSnapshot();
  store.refresh();
  store.setView("dedicated");
  assert.equal(emitted, 1);
  assert.equal(store.getSnapshot(), hydrated);
  store.setView("combined");
  assert.equal(emitted, 2);
  assert.equal(store.getServerSnapshot(), server);
  assert.equal(server.ready, false);
  unsubscribe();
  store.setView("dedicated");
  assert.equal(emitted, 2);
});
