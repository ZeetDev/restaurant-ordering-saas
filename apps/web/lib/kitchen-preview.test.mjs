import assert from "node:assert/strict";
import { test } from "node:test";

import {
  activityToken,
  createActivityReadStore,
} from "../../../packages/ui/src/lib/activity-store.ts";

import { kitchenMenuActivity } from "./kitchen-menu.ts";
import { initialKitchenPreview, kitchenPreviewReducer as apply } from "./kitchen-preview.ts";
import { kitchenQueueActivity, visibleKitchenTickets } from "./kitchen-queue.ts";

const ticketCommand = { type: "ticket", id: "R-204", status: "accepted" };
const menuCommand = { type: "availability", ids: ["tomato-soup"], available: false };

test("offline retries never invent a connection or modify tickets, menu, or ordering", () => {
  const initial = initialKitchenPreview(false);
  for (const command of [
    ticketCommand,
    menuCommand,
    { type: "ordering", paused: true },
    { type: "reset-queue" },
    { type: "reset-menu" },
  ])
    assert.equal(apply(initial, command), initial);
  const retried = apply(apply(initial, { type: "retry" }), { type: "retry" });
  assert.equal(retried.retryAttempts, 2);
  assert.equal(retried.connected, false);
  assert.equal(retried.tickets, initial.tickets);
  assert.equal(retried.menu, initial.menu);
  const restored = apply(retried, { type: "connection", connected: true });
  assert.equal(restored.tickets, initial.tickets);
  assert.equal(restored.menu, initial.menu);
  assert.equal(restored.retryAttempts, 0);
  assert.equal(restored.viewRevision, 1);
});

test("edited work and preferences survive connection loss, lock, and explicit recovery", () => {
  const original = initialKitchenPreview();
  const edited = apply(apply(apply(original, ticketCommand), menuCommand), {
    type: "preferences",
    patch: { newOrderSound: false, queueSort: "table", attentionMinutes: 20 },
  });
  const offline = apply(edited, { type: "connection", connected: false });
  const locked = apply(offline, { type: "session", session: "locked" });
  assert.equal(apply(locked, { type: "preferences", patch: { attentionMinutes: 8 } }), locked);
  const resumed = apply(apply(locked, { type: "session", session: "active" }), {
    type: "connection",
    connected: true,
  });
  assert.equal(resumed.tickets, edited.tickets);
  assert.equal(resumed.menu, edited.menu);
  assert.deepEqual(resumed.preferences, edited.preferences);
  assert.equal(resumed.tickets.find((ticket) => ticket.id === "R-204").status, "accepted");
  assert.equal(original.tickets.find((ticket) => ticket.id === "R-204").status, "new");
});

test("pausing future food submissions does not block existing kitchen preparation", () => {
  let state = apply(initialKitchenPreview(), { type: "ordering", paused: true });
  assert.equal(state.orderingRevision, 1);
  assert.equal(apply(state, { type: "ordering", paused: true }), state);
  for (const status of ["accepted", "preparing", "ready"])
    state = apply(state, { ...ticketCommand, status });
  assert.equal(state.tickets.find((ticket) => ticket.id === "R-204").status, "ready");
  assert.equal(state.orderingPaused, true);
  const resumed = apply(state, { type: "ordering", paused: false });
  assert.equal(resumed.orderingRevision, 2);
  assert.equal(resumed.tickets, state.tickets);
});

test("locked and ended preview sessions cannot change data; returning preserves the dataset", () => {
  for (const session of ["locked", "signed-out"]) {
    const closed = apply(initialKitchenPreview(), { type: "session", session });
    for (const command of [
      ticketCommand,
      menuCommand,
      { type: "reset-queue" },
      { type: "reset-menu" },
      { type: "ordering", paused: true },
    ])
      assert.equal(apply(closed, command), closed);
    const active = apply(closed, { type: "session", session: "active" });
    assert.equal(active.tickets, closed.tickets);
    assert.equal(active.menu, closed.menu);
    assert.equal(active.viewRevision, 1);
  }
});

test("attention settings change grouping and filters without creating unread revisions", () => {
  const original = initialKitchenPreview();
  const changed = apply(original, {
    type: "preferences",
    patch: { attentionMinutes: 20, attentionWarning: false },
  });
  assert.equal(
    visibleKitchenTickets(
      changed.tickets,
      "attention",
      "all",
      "oldest",
      changed.preferences.attentionMinutes,
    ).length,
    0,
  );
  const oldRevisions = new Map(
    kitchenQueueActivity(original.tickets, 12).map((event) => [event.id, event.revision]),
  );
  for (const event of kitchenQueueActivity(changed.tickets, 20))
    assert.equal(event.revision, oldRevisions.get(event.id));
  assert.equal(apply(original, { type: "preferences", patch: { attentionMinutes: 0 } }), original);
  assert.equal(apply(original, { type: "preferences", patch: { queueSort: "random" } }), original);
});

test("queue and menu resets remain independent and do not reset station preferences", () => {
  const edited = apply(apply(apply(initialKitchenPreview(), ticketCommand), menuCommand), {
    type: "preferences",
    patch: { readyReminder: false },
  });
  const queueReset = apply(edited, { type: "reset-queue" });
  assert.equal(queueReset.menu, edited.menu);
  assert.equal(queueReset.preferences, edited.preferences);
  const menuReset = apply(edited, { type: "reset-menu" });
  assert.equal(menuReset.tickets, edited.tickets);
  assert.equal(menuReset.preferences, edited.preferences);
});

test("queue resets preserve revision history so repeated actions remain unseen", () => {
  const reads = createActivityReadStore("preview:kitchen:queue-reset", {
    storage: () => null,
    subscribe: () => () => {},
  });
  const initial = initialKitchenPreview();
  let state = initial;
  reads.markSeen(kitchenQueueActivity(state.tickets));
  for (const status of ["accepted", "rejected", "accepted"]) {
    state = apply(state, { ...ticketCommand, status, reason: "Sold out" });
    const changed = kitchenQueueActivity(state.tickets).find(
      (event) => event.id === "kitchen:R-204",
    );
    assert.equal(reads.getSnapshot().has(activityToken(changed)), false);
    reads.markSeen([changed]);

    state = apply(state, { type: "reset-queue" });
    const reset = kitchenQueueActivity(state.tickets).find((event) => event.id === changed.id);
    assert.ok(Number(reset.revision) > Number(changed.revision));
    assert.equal(reads.getSnapshot().has(activityToken(reset)), false);
    reads.markSeen([reset]);
    const ticket = state.tickets.find((item) => item.id === "R-204");
    assert.equal(ticket.status, "new");
    assert.equal(ticket.rejectionReason, undefined);
    assert.deepEqual(
      state.tickets.filter((item) => item.id !== ticket.id),
      initial.tickets.filter((item) => item.id !== ticket.id),
    );
    assert.deepEqual(apply(state, { type: "reset-queue" }).tickets, state.tickets);
  }
  assert.equal(initial.tickets.find((ticket) => ticket.id === "R-204").revision, 1);
});

test("menu resets preserve item revisions and unique bulk change IDs", () => {
  const reads = createActivityReadStore("preview:kitchen:menu-reset", {
    storage: () => null,
    subscribe: () => () => {},
  });
  const initial = initialKitchenPreview();
  let state = initial;
  const ids = ["tomato-soup", "manchow-soup"];
  const changeIds = new Set();
  reads.markSeen(kitchenMenuActivity(state.menu.items));
  for (let cycle = 0; cycle < 3; cycle++) {
    state = apply(state, { type: "availability", ids, available: false });
    const changed = kitchenMenuActivity(state.menu.items).filter((event) =>
      ids.some((id) => event.id === `menu:${id}`),
    );
    for (const event of changed) assert.equal(reads.getSnapshot().has(activityToken(event)), false);
    reads.markSeen(changed);
    for (const change of state.menu.changes.slice(0, ids.length)) {
      assert.equal(changeIds.has(change.id), false);
      changeIds.add(change.id);
    }

    const sequence = state.menu.sequence;
    state = apply(state, { type: "reset-menu" });
    assert.equal(state.menu.sequence, sequence);
    assert.deepEqual(state.menu.changes, initial.menu.changes);
    const reset = kitchenMenuActivity(state.menu.items).filter((event) =>
      changed.some((previous) => previous.id === event.id),
    );
    for (const event of reset) {
      const previous = changed.find((item) => item.id === event.id);
      assert.ok(Number(event.revision) > Number(previous.revision));
      assert.equal(reads.getSnapshot().has(activityToken(event)), false);
    }
    reads.markSeen(reset);
    assert.ok(
      state.menu.items.filter((item) => ids.includes(item.id)).every((item) => item.available),
    );
    assert.deepEqual(
      state.menu.items.filter((item) => !ids.includes(item.id)),
      initial.menu.items.filter((item) => !ids.includes(item.id)),
    );
    assert.deepEqual(apply(state, { type: "reset-menu" }).menu, state.menu);
  }
  assert.equal(initial.menu.sequence, 0);
  assert.ok(initial.menu.items.every((item) => item.revision === 1));
});
