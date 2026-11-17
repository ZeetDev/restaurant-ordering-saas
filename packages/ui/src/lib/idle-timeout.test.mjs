import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import test from "node:test";

import { subscribeToIdleTimeout } from "./idle-timeout.ts";

test("idle timeout renews on user activity and expires only once", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  const target = new EventTarget();
  const onIdle = t.mock.fn();
  const dispose = subscribeToIdleTimeout(target, 300_000, onIdle);
  t.after(dispose);
  t.mock.timers.tick(299_000);
  assert.equal(onIdle.mock.callCount(), 0);
  target.dispatchEvent(new Event("keydown"));
  t.mock.timers.tick(299_999);
  assert.equal(onIdle.mock.callCount(), 0);
  t.mock.timers.tick(1);
  assert.equal(onIdle.mock.callCount(), 1);
  target.dispatchEvent(new Event("pointerdown"));
  t.mock.timers.tick(300_000);
  assert.equal(onIdle.mock.callCount(), 1);
});

test("returning from a suspended tab checks the deadline without renewing it", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  const target = new EventTarget();
  const onIdle = t.mock.fn();
  const dispose = subscribeToIdleTimeout(target, 300_000, onIdle);
  t.after(dispose);
  t.mock.timers.setTime(301_001);
  target.dispatchEvent(new Event("visibilitychange"));
  assert.equal(onIdle.mock.callCount(), 1);
});

test("cleanup cancels locking and removes activity listeners", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  const target = new EventTarget();
  const onIdle = t.mock.fn();
  const dispose = subscribeToIdleTimeout(target, 300_000, onIdle);
  dispose();
  for (const event of [
    "pointerdown",
    "pointermove",
    "keydown",
    "scroll",
    "focus",
    "visibilitychange",
  ]) {
    assert.equal(getEventListeners(target, event).length, 0);
  }
  target.dispatchEvent(new Event("scroll"));
  t.mock.timers.tick(600_000);
  assert.equal(onIdle.mock.callCount(), 0);
});
