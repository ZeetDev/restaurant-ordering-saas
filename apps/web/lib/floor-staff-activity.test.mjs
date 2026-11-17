import assert from "node:assert/strict";
import { test } from "node:test";

import {
  floorDashboardOrders,
  floorDashboardRequests,
  floorDashboardTables,
} from "../data/static/floor-staff-dashboard.ts";
import { floorHistoryRecords } from "../data/static/floor-staff-history.ts";

import { floorStaffActivity } from "./floor-staff-activity.ts";

test("history activity stays separate from workload and renews only for meaningful changes", () => {
  const record = floorHistoryRecords[0];
  const eventFor = (entry) => floorStaffActivity([], [], [], [entry])[0];
  const original = eventFor(record);
  assert.equal(original.id, `history:${record.id}`);
  assert.deepEqual(original.groups, ["history"]);
  assert.equal(
    eventFor({ ...record, occurredAt: "2026-10-17T15:00:00+05:30" }).revision,
    original.revision,
  );
  for (const change of [
    { amount: record.amount + 1 },
    { title: "Corrected service record" },
    { resultLabel: "Corrected" },
  ]) {
    assert.notEqual(eventFor({ ...record, ...change }).revision, original.revision);
  }
});

const build = (
  tables = floorDashboardTables,
  orders = floorDashboardOrders,
  requests = floorDashboardRequests,
) => floorStaffActivity(tables, orders, requests);

test("elapsed clocks and ordering do not generate activity", () => {
  const original = new Map(build().map((event) => [event.id, event.revision]));
  const ticked = build(
    floorDashboardTables
      .map((table) => ({ ...table, minutes: table.minutes + 1, billRequestedMinutes: 20 }))
      .reverse(),
    floorDashboardOrders
      .map((order) => ({ ...order, readyMinutes: order.readyMinutes + 1 }))
      .reverse(),
    floorDashboardRequests
      .map((request) => ({ ...request, minutes: request.minutes + 1 }))
      .reverse(),
  );
  for (const event of ticked) assert.equal(event.revision, original.get(event.id));
});

test("arrivals, delivery transitions, completed requests and bill handoffs create destination activity", () => {
  const original = new Map(build().map((event) => [event.id, event.revision]));
  const order = floorDashboardOrders.find((item) => item.status === "Ready");
  const request = floorDashboardRequests[0];
  const table = floorDashboardTables.find((item) => item.bill === "requested");
  const next = build(
    floorDashboardTables.map((item) => (item === table ? { ...item, bill: "settling" } : item)),
    [
      ...floorDashboardOrders.map((item) =>
        item === order ? { ...item, status: "Picked up" } : item,
      ),
      { ...order, id: "arrival" },
    ],
    floorDashboardRequests.map((item) => (item === request ? { ...item, completed: true } : item)),
  );
  assert.ok(next.some((event) => event.id === "order:arrival"));
  for (const [id, group] of [
    [`order:${order.id}`, "delivery:Picked up"],
    [`request:${request.id}`, "requests:completed"],
    [`bill:${table.number}`, "bills:settling"],
  ]) {
    const event = next.find((item) => item.id === id);
    assert.notEqual(event.revision, original.get(id));
    assert.ok(event.groups.includes(group));
  }
});

test("content changes and new visits renew activity without storing note text in revisions", () => {
  const original = new Map(build().map((event) => [event.id, event.revision]));
  const order = floorDashboardOrders[0];
  const updated = build(
    floorDashboardTables.map((table) =>
      table.number === order.table ? { ...table, visitId: "new-visit" } : table,
    ),
    floorDashboardOrders.map((item) =>
      item === order ? { ...item, note: "New guest note" } : item,
    ),
  );
  const changed = updated.find((event) => event.id === `order:${order.id}`);
  assert.notEqual(changed.revision, original.get(changed.id));
  assert.ok(!changed.revision.includes("New guest note"));
  assert.equal(new Set(updated.map((event) => event.id)).size, updated.length);
});

test("undo and repeated completion create distinct request revisions", () => {
  const request = floorDashboardRequests[0];
  const event = (completed, revision) =>
    build(undefined, undefined, [{ ...request, completed, revision }]).find(
      (item) => item.id === `request:${request.id}`,
    );
  const revisions = [event(false, 0), event(true, 1), event(false, 2), event(true, 3)];
  assert.equal(new Set(revisions.map((item) => item.revision)).size, 4);
  assert.ok(revisions[2].groups.includes("requests:open"));
  assert.ok(revisions[3].groups.includes("requests:completed"));
});

test("clearing and restoring a visit note remain new activity without flagging untouched empty notes", () => {
  const table = floorDashboardTables.find((entry) => entry.note);
  const noteEvent = (entry) =>
    build([entry], [], []).find((event) => event.id === `note:${entry.number}`);
  const original = noteEvent(table);
  const cleared = noteEvent({ ...table, note: "", noteRevision: 1 });
  const restored = noteEvent({ ...table, noteRevision: 2 });

  assert.ok(cleared, "Clearing a saved note must leave an update to acknowledge");
  assert.equal(new Set([original.revision, cleared.revision, restored.revision]).size, 3);
  assert.ok(cleared.groups.includes(`table:${table.number}`));
  assert.equal(noteEvent({ ...table, note: "" }), undefined);
});
