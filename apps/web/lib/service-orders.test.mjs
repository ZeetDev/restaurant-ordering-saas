import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { previewKitchenTickets } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { serviceAccess } from "./service-workspace.ts";

const require = createRequire(import.meta.url);
const orderId = "R-185";
const staffId = "kiran-kitchen";

function privateService(status = "New") {
  const store = createRestaurantPreviewStore();
  store.connect();
  store.dispatch({
    type: "rows",
    field: "orders",
    rows: [
      {
        key: orderId,
        changes: { status, revision: 1 },
      },
    ],
  });
  return store;
}

function assign(store, role, responsibilities) {
  const member = store.getSnapshot().staff.find((entry) => entry.id === staffId);
  store.dispatch({
    type: "adminStaffSave",
    draft: { ...member, role, responsibilities },
    expectedRevision: member.revision,
  });
}

function elements(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => elements(child, predicate));
  if (!node || typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...elements(node.props?.children, predicate)];
}

function textContent(node) {
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? textContent(node.props?.children) : "";
}

/** Render the real component with stateful hooks and private real order transitions. */
function ordersHarness(store, actorId = staffId) {
  const states = [];
  let cursor = 0;
  const kitchenCalls = [];
  const deliveryCalls = [];
  const compiled = ts.transpileModule(
    readFileSync(new URL("../components/service/service-orders.tsx", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react")
        return {
          useState(initial) {
            const index = cursor++;
            if (index >= states.length)
              states[index] = typeof initial === "function" ? initial() : initial;
            return [
              states[index],
              (value) => {
                states[index] = typeof value === "function" ? value(states[index]) : value;
              },
            ];
          },
        };
      if (name === "@/lib/restaurant-preview") return { restaurantPreview: store };
      if (name === "@/lib/service-workspace") return { serviceAccess };
      if (name === "@/lib/use-restaurant-preview")
        return { useRestaurantPreview: store.getSnapshot };
      if (name === "@workspace/ui/components/activity")
        return {
          ActivityBadge: "ActivityBadge",
          ActivityRecord: "ActivityRecord",
          useActivityOpened() {},
          useActivity: () => ({ unseen: [], acknowledge() {} }),
        };
      if (name === "@/components/floor-staff/floor-staff-preview-provider")
        return {
          useFloorStaffPreview: () => ({
            orders: store.getSnapshot().orders,
            online: true,
            advanceOrder(id) {
              deliveryCalls.push(id);
              const order = store.getSnapshot().orders.find((entry) => entry.id === id);
              store.dispatch({ type: "delivery", id, from: order.status, at: 1 });
            },
          }),
        };
      if (name === "@/components/kitchen/kitchen-preview-provider")
        return {
          useKitchenPreview: () => ({
            tickets: previewKitchenTickets(store.getSnapshot()),
            workspaceActive: true,
            updateTicket(id, status, reason) {
              kitchenCalls.push({ id, status, reason });
              store.dispatch({ type: "kitchenTicket", id, status, reason });
              return null;
            },
          }),
        };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  function render() {
    cursor = 0;
    return exports.ServiceOrders({ staffId: actorId, orderId, opening: 0 });
  }
  return {
    render,
    kitchenCalls,
    deliveryCalls,
    button: (tree, label) =>
      elements(tree, (node) => node.type === "Button" && textContent(node) === label)[0],
    dialog: (tree) => elements(tree, (node) => node.type === "KitchenRejectDialog")[0],
  };
}

test("an open Reject dialog cannot deliver an order that another operator marked Ready", () => {
  const store = privateService();
  const harness = ordersHarness(store, "aarav-owner");
  harness.button(harness.render(), "Reject").props.onClick();
  const captured = harness.dialog(harness.render()).props.ticket;
  for (const status of ["accepted", "preparing", "ready"])
    store.dispatch({ type: "kitchenTicket", id: orderId, status });
  const dialog = harness.dialog(harness.render());
  dialog.props.onConfirm(captured, "Item unavailable");
  assert.equal(store.getSnapshot().orders.find((order) => order.id === orderId).status, "Ready");
  assert.deepEqual(harness.kitchenCalls, []);
  assert.deepEqual(harness.deliveryCalls, []);
  assert.match(textContent(harness.render()), /changed while you were reviewing/i);
});

test("Floor and Cashier duties cannot use preparation or serving callbacks after access changes", () => {
  for (const [status, role, label] of [
    ["New", "floor", "Accept order"],
    ["New", "cashier", "Accept order"],
    ["Ready", "cashier", "Pick up"],
  ]) {
    const store = privateService(status);
    assign(store, "kitchen", ["kitchen", "floor", "cashier"]);
    const harness = ordersHarness(store);
    const previousAction = harness.button(harness.render(), label);
    assert.ok(previousAction, `${label} starts available to assigned duties`);
    assign(store, role, [role]);
    previousAction.props.onClick();
    assert.deepEqual(harness.kitchenCalls, []);
    assert.deepEqual(harness.deliveryCalls, []);
    assert.equal(store.getSnapshot().orders.find((order) => order.id === orderId).status, status);
    assert.equal(harness.button(harness.render(), label), undefined);
  }
});

test("a Kitchen acceptance performs exactly one transition despite a repeated captured click", () => {
  const store = privateService();
  const harness = ordersHarness(store);
  const accept = harness.button(harness.render(), "Accept order");
  assert.ok(accept);
  accept.props.onClick();
  accept.props.onClick();
  assert.deepEqual(harness.kitchenCalls, [{ id: orderId, status: "accepted", reason: undefined }]);
  assert.deepEqual(harness.deliveryCalls, []);
  assert.equal(store.getSnapshot().orders.find((order) => order.id === orderId).status, "Accepted");
  assert.ok(harness.button(harness.render(), "Start preparing"));
});
