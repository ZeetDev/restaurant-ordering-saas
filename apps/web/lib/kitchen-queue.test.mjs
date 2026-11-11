import assert from "node:assert/strict";
import { test } from "node:test";

import { kitchenQueuePreview } from "../data/static/kitchen-queue.ts";

import {
  kitchenLane,
  kitchenQueueActivity,
  transitionKitchenTicket,
  visibleKitchenTickets,
} from "./kitchen-queue.ts";

test("kitchen lifecycle requires acceptance and preparation and stops at ready", () => {
  const original = kitchenQueuePreview.find((ticket) => ticket.status === "new");
  assert.equal(transitionKitchenTicket(original, "ready"), original);
  const accepted = transitionKitchenTicket(original, "accepted");
  assert.equal(kitchenLane(accepted), "preparing");
  assert.equal(transitionKitchenTicket(accepted, "accepted"), accepted);
  const preparing = transitionKitchenTicket(accepted, "preparing");
  const ready = transitionKitchenTicket(preparing, "ready");
  assert.equal(ready.status, "ready");
  for (const next of ["new", "accepted", "preparing", "rejected", "served", "picked-up"]) {
    assert.equal(transitionKitchenTicket(ready, next, "reason"), ready);
  }
  assert.equal(original.status, "new");
  assert.deepEqual(ready.items, original.items);
});

test("rejection needs a reason, retains its context, and leaves active counts", () => {
  const ticket = kitchenQueuePreview[0];
  assert.equal(transitionKitchenTicket(ticket, "rejected", "   "), ticket);
  const rejected = transitionKitchenTicket(ticket, "rejected", "  Item unavailable  ");
  assert.equal(rejected.rejectionReason, "Item unavailable");
  assert.equal(rejected.table, ticket.table);
  assert.equal(kitchenLane(rejected), null);
  assert.deepEqual(visibleKitchenTickets([rejected], "all", "all", "oldest"), []);
});

test("queue views sort accurately, include accepted preparation, and preserve fixtures", () => {
  const before = structuredClone(kitchenQueuePreview);
  const all = visibleKitchenTickets(kitchenQueuePreview, "all", "all", "oldest");
  assert.equal(all.length, 9);
  assert.deepEqual(
    all.map((ticket) => ticket.minutes),
    [18, 15, 14, 9, 7, 6, 5, 4, 2],
  );
  assert.equal(visibleKitchenTickets(kitchenQueuePreview, "preparing", "all", "oldest").length, 4);
  assert.equal(visibleKitchenTickets(kitchenQueuePreview, "attention", "all", "oldest").length, 3);
  assert.equal(visibleKitchenTickets(kitchenQueuePreview, "new", "7", "newest")[0].id, "R-204");
  assert.deepEqual(kitchenQueuePreview, before);
});

test("time and sorting do not renew activity; a transition creates only its next revision", () => {
  const original = kitchenQueueActivity(kitchenQueuePreview);
  const later = kitchenQueueActivity(
    kitchenQueuePreview.map((ticket) => ({ ...ticket, minutes: ticket.minutes + 20 })).reverse(),
  );
  const revisions = new Map(original.map((event) => [event.id, event.revision]));
  for (const event of later) assert.equal(event.revision, revisions.get(event.id));
  const ticket = kitchenQueuePreview[0];
  const accepted = transitionKitchenTicket(ticket, "accepted");
  const event = kitchenQueueActivity([accepted])[0];
  assert.notEqual(event.revision, revisions.get(event.id));
  assert.ok(event.groups.includes("lane:preparing"));
  assert.equal(
    kitchenQueueActivity([transitionKitchenTicket(accepted, "accepted")])[0].revision,
    event.revision,
  );
});
