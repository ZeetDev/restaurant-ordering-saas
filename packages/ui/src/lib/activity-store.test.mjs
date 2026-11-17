import assert from "node:assert/strict";
import { test } from "node:test";

import { activityToken, createActivityReadStore } from "./activity-store.ts";

const event = (id, revision = "1") => ({ id, revision, groups: ["orders"] });

function browser() {
  const data = new Map();
  const listeners = new Set();
  const storage = {
    get length() {
      return data.size;
    },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      data.set(key, value);
      listeners.forEach((listener) => listener(key));
    },
  };
  return {
    storage: () => storage,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

test("reads survive refresh and do not acknowledge later revisions", () => {
  const environment = browser();
  const first = createActivityReadStore("preview:restaurant:user:floor", environment);
  first.subscribe(() => {});
  const ready = event("order:1", "ready");
  first.markSeen([ready]);
  const refreshed = createActivityReadStore("preview:restaurant:user:floor", environment);
  refreshed.subscribe(() => {});
  assert.ok(refreshed.getSnapshot().has(activityToken(ready)));
  assert.ok(!refreshed.getSnapshot().has(activityToken(event("order:1", "served"))));
  // Reading an older snapshot cannot clear a newer arrival.
  refreshed.markSeen([ready]);
  assert.equal(refreshed.getSnapshot().size, 1);
});

test("scope isolates restaurant, user, role, and environment", () => {
  const environment = browser();
  const source = createActivityReadStore("preview:r1:u1:floor", environment);
  source.subscribe(() => {});
  source.markSeen([event("order:1")]);
  for (const scope of [
    "live:r1:u1:floor",
    "preview:r2:u1:floor",
    "preview:r1:u2:floor",
    "preview:r1:u1:kitchen",
  ]) {
    const other = createActivityReadStore(scope, environment);
    other.subscribe(() => {});
    assert.equal(other.getSnapshot().size, 0);
  }
  assert.throws(() => createActivityReadStore(" ", environment));
});

test("two tabs merge acknowledgements without losing concurrent reads", () => {
  const environment = browser();
  const a = createActivityReadStore("floor", environment);
  const b = createActivityReadStore("floor", environment);
  a.subscribe(() => {});
  b.subscribe(() => {});
  a.markSeen([event("order:1")]);
  b.markSeen([event("order:2")]);
  assert.equal(a.getSnapshot().size, 2);
  assert.deepEqual(a.getSnapshot(), b.getSnapshot());
});

test("blocked storage falls back to memory and repeated reads do not emit", () => {
  const store = createActivityReadStore("floor", {
    storage() {
      throw new Error("Storage blocked");
    },
    subscribe: () => () => {},
  });
  assert.equal(store.getServerSnapshot(), null);
  let changes = 0;
  store.subscribe(() => changes++);
  store.markSeen([event("order:1")]);
  const snapshot = store.getSnapshot();
  store.markSeen([event("order:1")]);
  assert.equal(store.getSnapshot(), snapshot);
  assert.equal(changes, 2);
});

test("reads made while a tab was unmounted are refreshed on subscription", () => {
  const environment = browser();
  const a = createActivityReadStore("floor", environment);
  const unsubscribe = a.subscribe(() => {});
  unsubscribe();
  const b = createActivityReadStore("floor", environment);
  b.subscribe(() => {});
  b.markSeen([event("order:1")]);
  a.subscribe(() => {});
  assert.ok(a.getSnapshot().has(activityToken(event("order:1"))));
});
