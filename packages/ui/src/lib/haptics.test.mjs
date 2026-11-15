import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

const source = readFileSync(new URL("../behavior/haptics.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

function load({
  values = new Map(),
  coarse = true,
  reduced = false,
  hidden = false,
  supported = true,
  broken = false,
  blocked = false,
  full = false,
  server = false,
} = {}) {
  const calls = [];
  const listeners = new Map();
  let now = 100;
  let subscription;
  const window = {
    localStorage: {
      getItem(key) {
        if (blocked) throw new Error("blocked");
        return values.get(key) ?? null;
      },
      setItem(key, value) {
        if (blocked || full) throw new Error("unavailable");
        values.set(key, value);
      },
    },
    matchMedia: (query) => ({ matches: query.includes("coarse") ? coarse : reduced }),
    addEventListener(name, listener) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(listener);
    },
    removeEventListener(name, listener) {
      listeners.get(name)?.delete(listener);
    },
    dispatchEvent(event) {
      listeners.get(event.type)?.forEach((listener) => listener(event));
    },
  };
  const exports = {};
  runInNewContext(compiled, {
    exports,
    Event,
    ...(server
      ? {}
      : {
          window,
          document: { visibilityState: hidden ? "hidden" : "visible" },
          navigator: supported
            ? {
                vibrate(pattern) {
                  if (broken) throw new Error("device");
                  calls.push(pattern);
                },
              }
            : {},
        }),
    performance: { now: () => now },
    require: () => ({
      useSyncExternalStore(subscribe, snapshot, serverSnapshot) {
        subscription = subscribe;
        return server ? serverSnapshot() : snapshot();
      },
    }),
  });
  return {
    ...exports,
    calls,
    window,
    values,
    tick: (ms = 100) => {
      now += ms;
    },
    subscribe: (listener) => {
      exports.useHaptics();
      return subscription(listener);
    },
  };
}

test("haptics are safe during server rendering and on unsupported or failing devices", () => {
  for (const options of [
    { server: true },
    { supported: false },
    { broken: true },
    { coarse: false },
  ]) {
    const adapter = load(options);
    assert.doesNotThrow(() => adapter.hapticFeedback("tap"));
    assert.equal(adapter.calls.length, 0);
  }
  assert.equal(load({ server: true }).useHaptics().enabled, true);
  assert.equal(load().useHaptics().enabled, true);
});

test("off preference suppresses feedback across route remounts and reloads", () => {
  const values = new Map();
  const first = load({ values });
  first.useHaptics().setEnabled(false);
  assert.equal(values.get("restaurant-haptics-enabled"), "false");
  assert.equal(first.useHaptics().enabled, false);
  first.hapticFeedback("tap");
  assert.deepEqual(first.calls, [0]);
  const reloaded = load({ values });
  assert.equal(reloaded.useHaptics().enabled, false);
  reloaded.hapticFeedback("success");
  assert.equal(reloaded.calls.length, 0);
});

test("blocked and full storage keep the off preference effective for the session", () => {
  for (const options of [
    { blocked: true },
    { full: true, values: new Map([["restaurant-haptics-enabled", "true"]]) },
  ]) {
    const adapter = load(options);
    adapter.useHaptics().setEnabled(false);
    assert.equal(adapter.useHaptics().enabled, false);
    adapter.hapticFeedback("selection");
    assert.deepEqual(adapter.calls, [0]);
  }
});

test("reduced motion and hidden pages suppress haptics; rapid actions deduplicate", () => {
  for (const options of [{ reduced: true }, { hidden: true }]) {
    const adapter = load(options);
    adapter.hapticFeedback("tap");
    assert.equal(adapter.calls.length, 0);
  }
  const adapter = load();
  adapter.hapticFeedback("tap");
  adapter.hapticFeedback("selection");
  assert.deepEqual(adapter.calls, [12]);
  adapter.tick();
  adapter.hapticFeedback("selection");
  assert.deepEqual(adapter.calls, [12, 8]);
});

test("preference subscriptions react to same-tab and cross-tab changes and clean up", () => {
  const adapter = load();
  let changes = 0;
  const unsubscribe = adapter.subscribe(() => {
    changes++;
  });
  adapter.useHaptics().setEnabled(false);
  adapter.window.dispatchEvent({ type: "storage", key: "unrelated" });
  assert.equal(changes, 1);
  adapter.values.set("restaurant-haptics-enabled", "true");
  adapter.window.dispatchEvent({ type: "storage", key: "restaurant-haptics-enabled" });
  assert.equal(changes, 2);
  assert.equal(adapter.useHaptics().enabled, true);
  unsubscribe();
  adapter.window.dispatchEvent({ type: "storage", key: null });
  assert.equal(changes, 2);
});
