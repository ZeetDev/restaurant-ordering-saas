import assert from "node:assert/strict";
import test from "node:test";

import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { serviceAccess } from "./service-workspace.ts";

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

test("role changes cannot preserve a stale Kitchen action or enable inactive accounts", () => {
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
