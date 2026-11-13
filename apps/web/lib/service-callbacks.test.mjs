import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { cashierBalance, settleCashierPreview } from "./cashier-bills.ts";
import { newTokenDraft } from "./cashier-counter-tokens.ts";
import { previewCounterTokens } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { previewBills } from "./restaurant-preview-model.ts";

const require = createRequire(import.meta.url);

function sharedStorage() {
  const records = new Map();
  return {
    get length() {
      return records.size;
    },
    key: (index) => [...records.keys()][index] ?? null,
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

/** Exercise the real provider callbacks with a captured render and a private journal.
 * Hooks are synchronous test doubles; no browser storage or restaurant is touched. */
function providerHarness(store) {
  const cache = new Map();
  const hookUpdates = [];
  const react = {
    createContext: () => ({ Provider: "Provider" }),
    useContext: () => null,
    useEffect: () => {},
    useMemo: (create) => create(),
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    useState: (initial) => [
      typeof initial === "function" ? initial() : initial,
      (next) => hookUpdates.push(next),
    ],
  };
  function load(relative) {
    if (cache.has(relative)) return cache.get(relative);
    const exports = {};
    cache.set(relative, exports);
    const file = new URL(`../${relative}`, import.meta.url);
    const compiled = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    runInNewContext(compiled, {
      exports,
      crypto,
      Date,
      require(name) {
        if (name === "react") return react;
        if (name === "react/jsx-runtime") return require(name);
        if (name === "@workspace/ui/components/activity")
          return { ActivityProvider: "ActivityProvider" };
        if (name === "@workspace/ui/hooks/use-idle-timeout") return { useIdleTimeout() {} };
        if (name === "@/lib/restaurant-preview" || name === "./restaurant-preview")
          return { restaurantPreview: store, connectRestaurantPreview() {} };
        if (name === "@/lib/use-restaurant-preview") return load("lib/use-restaurant-preview.ts");
        if (name.startsWith("@/"))
          return require(fileURLToPath(new URL(`../${name.slice(2)}.ts`, import.meta.url)));
        return require(name);
      },
    });
    return exports;
  }
  function value(node, method) {
    if (node?.props?.value?.[method]) return node.props.value;
    for (const child of [node?.props?.children].flat()) {
      const result = value(child, method);
      if (result) return result;
    }
    return undefined;
  }
  return {
    floor: () =>
      value(
        load("components/floor-staff/floor-staff-preview-provider.tsx").FloorStaffPreviewProvider({
          children: null,
        }),
        "saveNote",
      ),
    cashier: () =>
      value(
        load("components/cashier/cashier-preview-provider.tsx").CashierPreviewProvider({
          children: null,
        }),
        "resolvePending",
      ),
    hookUpdates,
  };
}

test("a captured Floor note save cannot write into a replacement visit or invent history", () => {
  const storage = sharedStorage();
  const floor = createRestaurantPreviewStore();
  floor.connect(storage);
  floor.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "OLD-VISIT-6" });
  const harness = providerHarness(floor);
  const stale = harness.floor();
  const other = createRestaurantPreviewStore();
  other.connect(storage);
  other.dispatch({ type: "closeEmptyVisit", visitId: "OLD-VISIT-6" });
  other.dispatch({ type: "startVisit", table: 6, guests: 2, visitId: "NEW-VISIT-6" });
  const beforeHistory = JSON.stringify(other.getSnapshot().history);
  stale.saveNote(6, "Previous guests: no peanuts");
  assert.equal(floor.getSnapshot().tables.find((table) => table.number === 6).note, "");
  assert.equal(JSON.stringify(floor.getSnapshot().history), beforeHistory);
  assert.ok(harness.hookUpdates.some((update) => update?.message));

  harness.floor().saveNote(6, "Current guests: terrace seating");
  assert.equal(
    floor.getSnapshot().tables.find((table) => table.number === 6).note,
    "Current guests: terrace seating",
  );
  assert.equal(
    floor
      .getSnapshot()
      .history.filter(
        (entry) => entry.visitId === "NEW-VISIT-6" && entry.title === "Visit note updated",
      ).length,
    1,
  );
});

function pendingPayment(store, reference) {
  const bill = previewBills(store.getSnapshot())[0];
  const draft = {
    method: "UPI",
    reference,
    cashReceived: "",
    amountVerified: true,
    receiptVerified: true,
  };
  const result = settleCashierPreview(
    bill,
    { status: "unpaid" },
    draft,
    "pending",
    cashierBalance(bill),
  );
  assert.equal(result.ok, true);
  const current = store.getSnapshot().cashier;
  store.patchCashier({
    ...current,
    drafts: { ...current.drafts, [bill.id]: draft },
    settlements: { ...current.settlements, [bill.id]: result.settlement },
    revisions: { ...current.revisions, [bill.id]: (current.revisions[bill.id] ?? 0) + 1 },
  });
  return bill.id;
}

test("a captured Cashier confirmation for payment A cannot resolve replacement payment B", () => {
  const storage = sharedStorage();
  const first = createRestaurantPreviewStore();
  first.connect(storage);
  const id = pendingPayment(first, "PAYMENT-A");
  const harness = providerHarness(first);
  const stale = harness.cashier();
  const other = createRestaurantPreviewStore();
  other.connect(storage);
  const current = other.getSnapshot().cashier;
  other.patchCashier({
    ...current,
    settlements: { ...current.settlements, [id]: { status: "unpaid" } },
    revisions: { ...current.revisions, [id]: (current.revisions[id] ?? 0) + 1 },
  });
  pendingPayment(other, "PAYMENT-B");
  assert.match(stale.resolvePending(id, true), /changed|latest|review/i);
  assert.equal(first.getSnapshot().cashier.settlements[id].status, "pending");
  assert.equal(first.getSnapshot().cashier.settlements[id].payment.reference, "PAYMENT-B");

  assert.equal(harness.cashier().resolvePending(id, true), null);
  assert.equal(first.getSnapshot().cashier.settlements[id].status, "paid");
  assert.equal(first.getSnapshot().cashier.settlements[id].payment.reference, "PAYMENT-B");
});

test("a captured counter-token confirmation cannot resolve a newer pending payment or create its order", () => {
  const storage = sharedStorage();
  const first = createRestaurantPreviewStore();
  first.connect(storage);
  const token = previewCounterTokens(first.getSnapshot()).find((entry) => entry.id === "A106");
  const draft = newTokenDraft(token, "UPI");
  draft.payment = {
    ...draft.payment,
    reference: "TOKEN-PAYMENT-A",
    amountVerified: true,
    receiptVerified: true,
  };
  const harness = providerHarness(first);
  assert.equal(harness.cashier().submitToken(token.id, draft, "pending"), null);
  const stale = harness.cashier();
  const other = createRestaurantPreviewStore();
  other.connect(storage);
  const secondHarness = providerHarness(other);
  assert.equal(secondHarness.cashier().resolveToken(token.id, false), null);
  const replacement = { ...draft, payment: { ...draft.payment, reference: "TOKEN-PAYMENT-B" } };
  assert.equal(secondHarness.cashier().submitToken(token.id, replacement, "pending"), null);
  const orderCount = other.getSnapshot().orders.length;
  assert.match(stale.resolveToken(token.id, true), /changed|latest|review/i);
  assert.equal(first.getSnapshot().cashier.tokenResults[token.id].status, "pending");
  assert.equal(first.getSnapshot().cashier.tokenResults[token.id].reference, "TOKEN-PAYMENT-B");
  assert.equal(first.getSnapshot().orders.length, orderCount);
  assert.equal(harness.cashier().resolveToken(token.id, true), null);
  assert.equal(first.getSnapshot().cashier.tokenResults[token.id].status, "sent");
  assert.equal(first.getSnapshot().orders.length, orderCount + 1);
});
