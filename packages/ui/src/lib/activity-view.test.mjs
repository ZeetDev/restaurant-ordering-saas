import assert from "node:assert/strict";
import { test } from "node:test";

import { activityToken, createActivityReadStore } from "./activity-store.ts";
import { observeActivityActivation } from "./activity-view.ts";

test("hover, focus, scrolling and elapsed time never acknowledge a record", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const record = new EventTarget();
  let reads = 0;
  const stop = observeActivityActivation(record, () => reads++);
  for (const type of [
    "mouseenter",
    "mouseover",
    "pointerenter",
    "pointermove",
    "focus",
    "focusin",
    "scroll",
    "visibilitychange",
  ])
    record.dispatchEvent(new Event(type));
  t.mock.timers.tick(60_000);
  assert.equal(reads, 0);
  record.dispatchEvent(new Event("click"));
  assert.equal(reads, 1);
  stop();
});

test("clicking a record or badge acknowledges exactly the captured revision", () => {
  const record = new EventTarget();
  const store = createActivityReadStore("preview:floor:click", {
    storage: () => null,
    subscribe: () => () => {},
  });
  store.subscribe(() => {});
  const original = { id: "order:1", revision: "ready", groups: ["orders"] };
  const update = { ...original, revision: "picked-up" };
  const stop = observeActivityActivation(record, () => store.markSeen([original]));
  record.dispatchEvent(new Event("click"));
  assert.ok(store.getSnapshot().has(activityToken(original)));
  assert.ok(!store.getSnapshot().has(activityToken(update)));
  stop();
});

test("unmounting removes the click acknowledgement", () => {
  const record = new EventTarget();
  let reads = 0;
  const stop = observeActivityActivation(record, () => reads++);
  stop();
  record.dispatchEvent(new Event("click"));
  assert.equal(reads, 0);
});
