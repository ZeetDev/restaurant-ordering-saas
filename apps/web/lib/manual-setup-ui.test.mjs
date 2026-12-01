import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { emptyBusinessMenuDraft } from "../data/static/business-setup.ts";
import {
  manualSetupSteps,
  ownerOnboardingSteps,
  walkthroughStages,
} from "../data/static/manual-setup.ts";
import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";

import { validateBusinessLocale } from "./business-money.ts";
import * as setup from "./manual-setup-preview.ts";
import { validateOnboardingBusinessDetails } from "./onboarding-business-details.ts";
const require = createRequire(import.meta.url);
function nodes(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => nodes(child, predicate));
  if (!node || typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...nodes(node.props?.children, predicate)];
}
function content(node) {
  if (Array.isArray(node)) return node.map(content).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? content(node.props?.children) : "";
}
function screen(initialStep, initial = setup.freshManualSetup(), requestedTable) {
  setup.writeManualSetupDraft(initial);
  setup.writeBusinessDetailsDraft({
    ...emptyOnboardingBusinessDetails,
    name: "Market Café",
    country: "GB",
    currency: "GBP",
    businessType: "cafe",
    address: "7 Market Street",
    phone: "+44 2079460958",
  });
  let requestedStep = initialStep;
  let slots = [],
    cursor = 0,
    lastKey;
  const effects = [];
  const routes = [];
  function navigateTo(path) {
    routes.push(path);
    requestedStep = new URL(path, "https://example.test").searchParams.get("step") || "setup";
  }
  const exports = {};
  const compiled = ts.transpileModule(
    readFileSync(
      new URL("../components/owner/manual-setup-onboarding.tsx", import.meta.url),
      "utf8",
    ),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;
  runInNewContext(compiled, {
    exports,
    requestAnimationFrame: (fn) => fn(),
    require: function requireModule(name) {
      if (name === "./owner-onboarding-shell") {
        const shellExports = {};
        const shellCode = ts.transpileModule(
          readFileSync(
            new URL("../components/owner/owner-onboarding-shell.tsx", import.meta.url),
            "utf8",
          ),
          {
            compilerOptions: {
              target: ts.ScriptTarget.ES2022,
              module: ts.ModuleKind.CommonJS,
              jsx: ts.JsxEmit.ReactJSX,
            },
          },
        ).outputText;
        runInNewContext(shellCode, { exports: shellExports, require: requireModule });
        return shellExports;
      }
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react")
        return {
          useState(initial) {
            const index = cursor++;
            if (!(index in slots))
              slots[index] = typeof initial === "function" ? initial() : initial;
            return [
              slots[index],
              (next) => {
                slots[index] = typeof next === "function" ? next(slots[index]) : next;
              },
            ];
          },
          useRef(initial) {
            const index = cursor++;
            if (!(index in slots)) slots[index] = { current: initial };
            return slots[index];
          },
          useEffect(fn) {
            effects.push(fn);
          },
          useSyncExternalStore: () => true,
        };
      if (name === "next/navigation")
        return { useRouter: () => ({ push: navigateTo, replace: navigateTo }) };
      if (name.endsWith("/haptics")) return { useHaptics: () => ({ feedback() {} }) };
      if (name === "@/lib/manual-setup-preview") return setup;
      if (name === "@/lib/onboarding-business-details")
        return { validateOnboardingBusinessDetails };
      if (name === "@/lib/business-money") return { validateBusinessLocale };
      if (name === "@/data/static/manual-setup")
        return { manualSetupSteps, walkthroughStages, ownerOnboardingSteps };
      if (name.endsWith("auth-snackbar"))
        return { AuthValidationSummary: "AuthValidationSummary", authSnackbar() {} };
      if (name === "next/link") return { __esModule: true, default: "Link" };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  return {
    routes,
    navigate(step) {
      requestedStep = step;
    },
    render() {
      cursor = 0;
      effects.length = 0;
      const root = exports.ManualSetupOnboarding({ requestedStep, requestedTable });
      if (root.key !== lastKey) {
        slots = [];
        lastKey = root.key;
      }
      let tree = root;
      while (typeof tree?.type === "function") tree = tree.type(tree.props);
      effects.splice(0).forEach((fn) => fn());
      return tree;
    },
  };
}
const button = (tree, text) =>
  nodes(tree, (node) => node.type === "Button" && content(node) === text)[0];
const component = (tree, name) => nodes(tree, (node) => node.type === name)[0];

function setupWithThreeItems() {
  return ["Tea", "Coffee", "Lemonade"].reduce(
    (value, name) =>
      setup.saveSetupMenuItem(
        value,
        { ...emptyBusinessMenuDraft, name, category: "Drinks", price: "3.50" },
        "GBP",
        crypto.randomUUID(),
      ).value,
    setup.freshManualSetup(),
  );
}

test("saving a setup task persists its completion before the next screen mounts", () => {
  const app = screen("team", setupWithThreeItems());
  button(app.render(), "Next").props.onClick();
  assert.equal(app.routes.at(-1), "/onboarding?step=test");
  assert.ok(setup.readManualSetupDraft().value.reviewed.includes("team"));
  assert.match(content(app.render()), /Try your first order/);
});
test("navigation and browser back preserve unfinished menu data and display the requested screen", () => {
  const app = screen("menu", setupWithThreeItems());
  component(app.render(), "ManualMenuSetup").props.update((value) => ({
    ...value,
    menuDraft: { ...value.menuDraft, name: "Unfinished tea" },
  }));
  button(app.render(), "Next").props.onClick();
  assert.equal(app.routes.length, 0);
  assert.ok(component(app.render(), "AuthValidationSummary").props.errors.menuDraft);
  button(app.render(), "Previous").props.onClick();
  assert.equal(app.routes.at(-1), "/onboarding?step=contact");
  assert.equal(setup.readManualSetupDraft().value.menuDraft.name, "Unfinished tea");
  app.navigate("menu");
  assert.equal(
    component(app.render(), "ManualMenuSetup").props.value.menuDraft.name,
    "Unfinished tea",
  );
  app.navigate("billing");
  assert.ok(component(app.render(), "ManualBillingSettings"));
  app.navigate("menu");
  assert.ok(component(app.render(), "ManualMenuSetup"));
});

test("later step links return to Menu until three items and one orderable item are saved", () => {
  const ready = setupWithThreeItems();
  const twoItems = { ...ready, menu: ready.menu.slice(0, 2) };
  for (const step of ["tables", "service", "billing", "team", "test", "review"]) {
    const app = screen(step, twoItems);
    assert.ok(component(app.render(), "ManualMenuSetup"));
    assert.equal(app.routes.at(-1), "/onboarding?step=menu");
    assert.equal(button(app.render(), "Next").props.disabled, true);
  }

  const app = screen("tables", {
    ...ready,
    menu: ready.menu.map((item, index) => ({
      ...item,
      details: { ...item.details, visible: index === 0, available: index !== 0 },
    })),
  });
  assert.ok(component(app.render(), "ManualMenuSetup"));
  assert.equal(app.routes.at(-1), "/onboarding?step=menu");
  assert.equal(button(app.render(), "Next").props.disabled, true);
  component(app.render(), "ManualMenuSetup").props.update((value) => ({
    ...value,
    menu: value.menu.map((item) => ({ ...item, details: { ...item.details, available: true } })),
  }));
  assert.equal(button(app.render(), "Next").props.disabled, false);
  button(app.render(), "Next").props.onClick();
  assert.equal(app.routes.at(-1), "/onboarding?step=tables");
  assert.ok(component(app.render(), "ManualTablesSetup"));
});

test("invalid service settings keep the current screen and focusable field errors", () => {
  const app = screen("service", setupWithThreeItems());
  button(app.render(), "Next").props.onClick();
  assert.equal(app.routes.length, 0);
  assert.ok(component(app.render(), "AuthValidationSummary").props.errors.timezone);
  assert.ok(component(app.render(), "ManualServiceSettings"));
});

test("table-specific walkthrough uses the QR table and rejects a removed table", () => {
  const initial = setupWithThreeItems();
  const table = { id: crypto.randomUUID(), number: "18", seats: "4" };
  initial.tables = [{ id: crypto.randomUUID(), number: "1", seats: "2" }, table];
  initial.billing.taxMode = "none";
  initial.reviewed = ["billing"];
  for (const [id, expected] of [
    [table.id, /Table 18/],
    ["removed-table", /This table is no longer/],
  ]) {
    const app = screen("test", initial, id);
    const child = nodes(app.render(), (node) => node.type?.name === "TestWalkthrough")[0];
    assert.equal(child.props.tableId, id);
    assert.match(content(child.type(child.props)), expected);
  }
});
