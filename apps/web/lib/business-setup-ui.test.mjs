import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { businessCountries, businessTypes } from "../data/static/business-locales.ts";
import { businessSetupSteps, emptyBusinessMenuDraft } from "../data/static/business-setup.ts";

import * as businessSetup from "./business-setup.ts";
import { applyOwnerBusinessCommand, ownerBusinessSnapshot } from "./business-setup-preview.ts";
import { createOwnerSetupStore } from "./owner-setup-store.ts";

const require = createRequire(import.meta.url);
const ownerId = "c1111111-1111-4111-8111-111111111111";
const itemId = "c2222222-2222-4222-8222-222222222222";
const profile = {
  country: "JP",
  currency: "JPY",
  businessType: "cafe",
  name: "Market Café",
  outlet: "Main",
  ownerName: "Owner",
  email: "owner@example.com",
  phone: "+81 123456789",
  address: "7 Market Street",
};
function nodes(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => nodes(child, predicate));
  if (!node || typeof node !== "object") return [];
  // M3E's render prop supplies the underlying semantic element and its handlers.
  if (node.props?.render) {
    const { render, ...props } = node.props;
    node = { ...render, props: { ...props, ...render.props } };
  }
  return [...(predicate(node) ? [node] : []), ...nodes(node.props?.children, predicate)];
}
function content(node) {
  if (Array.isArray(node)) return node.map(content).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? content(node.props?.children) : "";
}
function harness(step = "restaurant", setup) {
  const store = createOwnerSetupStore();
  store.connect();
  store.start(ownerId, "Owner", "owner@example.com", { country: "JP", currency: "JPY" });
  store.dispatch({ type: "emailPreviewConfirmed" });
  if (step !== "restaurant")
    applyOwnerBusinessCommand(store, { type: "profile", profile }, store.getSnapshot().revision);
  setup?.(store);
  const initial = ownerBusinessSnapshot(store.getSnapshot());
  const slots = [];
  let cursor = 0;
  const calls = [];
  const routes = [];
  const exports = {};
  const compiled = ts.transpileModule(
    readFileSync(new URL("../components/owner/business-setup-wizard.tsx", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;
  runInNewContext(compiled, {
    exports,
    crypto,
    structuredClone,
    requestAnimationFrame: (fn) => fn(),
    document: { getElementById: () => null },
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "@workspace/ui/behavior/haptics")
        return { useHaptics: () => ({ feedback: () => {} }) };
      if (name === "react")
        return {
          useState(initial) {
            const index = cursor++;
            if (!(index in slots))
              slots[index] = typeof initial === "function" ? initial() : initial;
            return [
              slots[index],
              (value) => {
                slots[index] = typeof value === "function" ? value(slots[index]) : value;
              },
            ];
          },
          useRef(initial) {
            const index = cursor++;
            if (!(index in slots)) slots[index] = { current: initial };
            return slots[index];
          },
        };
      if (name === "next/navigation")
        return {
          useRouter: () => ({
            replace: (path) => routes.push(path),
            push: (path) => routes.push(path),
          }),
        };
      if (name === "@/lib/business-setup") return businessSetup;
      if (name === "@/data/static/business-setup")
        return { businessSetupSteps, emptyBusinessMenuDraft };
      if (name === "@/data/static/business-locales") return { businessCountries, businessTypes };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  function render() {
    cursor = 0;
    return exports.BusinessSetupWizard({
      initial,
      requestedStep: step,
      preview: true,
      run: async (command, version) => {
        calls.push(command);
        return applyOwnerBusinessCommand(store, command, version);
      },
      reload: async () => ownerBusinessSnapshot(store.getSnapshot()),
    });
  }
  return {
    render,
    store,
    calls,
    routes,
    component: (tree, type) => nodes(tree, (node) => node.type === type)[0],
    button: (tree, text) =>
      nodes(tree, (node) => node.type === "Button" && content(node) === text)[0],
    flush: () => new Promise((resolve) => setImmediate(resolve)),
  };
}

test("wizard business validation blocks skipping and repeated submit persists only one complete action", async () => {
  const app = harness();
  let tree = app.render();
  await nodes(tree, (node) => node.type === "form")[0].props.onSubmit({ preventDefault() {} });
  assert.equal(app.calls.length, 0);
  assert.ok(Object.keys(app.component(app.render(), "FormValidationSummary").props.errors).length);
  app.component(app.render(), "BusinessProfileFields").props.onChange(profile);
  tree = app.render();
  await nodes(tree, (node) => node.type === "form")[0].props.onSubmit({ preventDefault() {} });
  assert.equal(app.calls.length, 0);
  tree = app.render();
  assert.equal(app.component(tree, "BusinessProfileFields").props.section, "contact");
  const submit = nodes(tree, (node) => node.type === "form")[0].props.onSubmit;
  await Promise.all([submit({ preventDefault() {} }), submit({ preventDefault() {} })]);
  assert.equal(app.calls.length, 1);
  assert.equal(app.store.getSnapshot().step, "menu");
  assert.ok(app.routes.includes("/onboarding?step=menu"));
});

test("wizard retains a resumed menu edit identity and saves individual tables from the review navigation", async () => {
  const app = harness("menu", (store) => {
    let state = ownerBusinessSnapshot(store.getSnapshot());
    const draft = businessSetup.businessMenuDraftSchema.parse({
      ...emptyBusinessMenuDraft,
      name: "Tea",
      category: "Drinks",
      price: "500",
    });
    state = applyOwnerBusinessCommand(
      store,
      { type: "menuSave", id: itemId, draft },
      state.version,
    );
    applyOwnerBusinessCommand(
      store,
      {
        type: "progress",
        step: "menu",
        draft: { menuDraft: { ...draft, name: "Green tea", price: "600" }, menuEditingId: itemId },
      },
      state.version,
    );
  });
  let tree = app.render();
  assert.equal(app.component(tree, "BusinessMenuEditor").props.open, false);
  app.button(tree, "Resume item draft").props.onClick();
  tree = app.render();
  assert.equal(app.component(tree, "BusinessMenuEditor").props.open, true);
  assert.equal(app.component(tree, "BusinessMenuEditor").props.editing, true);
  const editor = app.component(tree, "BusinessMenuEditor");
  editor.props.onSave(editor.props.draft);
  await app.flush();
  tree = app.render();
  assert.equal(app.component(tree, "BusinessMenuEditor").props.open, false);
  assert.equal(app.store.getSnapshot().menu.length, 1);
  assert.equal(app.store.getSnapshot().menu[0].id, itemId);
  assert.equal(app.store.getSnapshot().menu[0].name, "Green tea");
  await app.button(tree, "Continue to tables").props.onClick();
  await app.flush();
  tree = app.render();
  const tableId = crypto.randomUUID();
  app.component(tree, "BusinessTableEditor").props.onChange([
    { id: tableId, number: "21", seats: "6" },
    { id: crypto.randomUUID(), number: "7", seats: "2" },
  ]);
  tree = app.render();
  const review = nodes(
    tree,
    (node) => node.type === "button" && content(node).endsWith("Review"),
  )[0];
  await review.props.onClick();
  await app.flush();
  assert.deepEqual(
    app.store.getSnapshot().tables.map(({ number, seats }) => ({ number, seats })),
    [
      { number: 21, seats: 6 },
      { number: 7, seats: 2 },
    ],
  );
  assert.equal(app.store.getSnapshot().step, "review");
});

test("wizard saves incomplete edits before exiting and rejects duplicate table numbers inline", async () => {
  const app = harness("tables");
  let tree = app.render();
  const rows = [
    { id: crypto.randomUUID(), number: "7", seats: "2" },
    { id: crypto.randomUUID(), number: "7", seats: "6" },
  ];
  app.component(tree, "BusinessTableEditor").props.onChange(rows);
  tree = app.render();
  await app.button(tree, "Save tables & review").props.onClick();
  assert.equal(app.calls.length, 0);
  assert.ok(app.component(app.render(), "FormValidationSummary").props.errors["table-1-number"]);
  app
    .component(app.render(), "BusinessTableEditor")
    .props.onChange([{ ...rows[0], number: "", seats: "" }]);
  await app.button(app.render(), "Save & exit").props.onClick();
  await app.flush();
  assert.equal(app.store.getSnapshot().tables.length, 0);
  assert.equal(app.store.getSnapshot().tableRowsDraft[0].number, "");
  assert.ok(app.routes.includes("/workspace?setup=saved"));
});
