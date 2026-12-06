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
import { reviewedBranding } from "../data/static/onboarding-test-fixtures.mjs";

import { validateBusinessLocale } from "./business-money.ts";
import * as setup from "./manual-setup-preview.ts";
import * as detailsValidation from "./onboarding-business-details.ts";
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
function screen(
  initialStep,
  initial = setup.freshManualSetup(),
  requestedTable,
  renderSettings = false,
  country = "GB",
) {
  setup.writeManualSetupDraft(initial);
  setup.writeBusinessDetailsDraft({
    ...emptyOnboardingBusinessDetails,
    name: "Market Café",
    country,
    currency: "GBP",
    businessType: "cafe",
    address: "7 Market Street",
    phone: "+44 2079460958",
    branding: reviewedBranding,
  });
  let requestedStep = initialStep;
  let slots = [],
    cursor = 0,
    lastKey;
  const effects = [];
  const routes = [];
  function navigateTo(path) {
    routes.push(path);
    const params = new URL(path, "https://example.test").searchParams;
    requestedStep = params.get("step") || "setup";
    requestedTable = params.get("table") ?? undefined;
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
      if (
        name === "./owner-onboarding-shell" ||
        (renderSettings && name === "./manual-setup-settings")
      ) {
        const componentExports = {};
        const componentCode = ts.transpileModule(
          readFileSync(
            new URL(`../components/owner/${name.slice(2)}.tsx`, import.meta.url),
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
        runInNewContext(componentCode, { exports: componentExports, require: requireModule });
        return componentExports;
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
      if (name === "@/lib/onboarding-business-details") return detailsValidation;
      if (name === "@/lib/business-money") return { validateBusinessLocale };
      if (name === "@/data/static/manual-setup")
        return { manualSetupSteps, walkthroughStages, ownerOnboardingSteps };
      if (name.endsWith("auth-snackbar"))
        return { AuthValidationSummary: "AuthValidationSummary", authSnackbar() {} };
      if (name.endsWith("/auth-field")) return { AuthField: "AuthField", fieldDescription() {} };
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
      if (renderSettings) {
        const name =
          requestedStep === "billing" ? "ManualBillingSettings" : "ManualServiceSettings";
        const section = nodes(tree, (node) => node.type?.name === name)[0];
        tree = section.type(section.props);
      }
      effects.splice(0).forEach((fn) => fn());
      return tree;
    },
  };
}
const button = (tree, text) =>
  nodes(tree, (node) => node.type === "Button" && content(node) === text)[0];
const component = (tree, name) => nodes(tree, (node) => node.type === name)[0];

function setupWithThreeItems() {
  const value = ["Tea", "Coffee", "Lemonade"].reduce(
    (value, name) =>
      setup.saveSetupMenuItem(
        value,
        { ...emptyBusinessMenuDraft, name, category: "Drinks", price: "3.50" },
        "GBP",
        crypto.randomUUID(),
      ).value,
    setup.freshManualSetup(),
  );
  value.tables = ["1", "2"].map((number) => ({ id: crypto.randomUUID(), number, seats: "2" }));
  return value;
}

test("finishing from Team returns to the first unfinished setting", () => {
  const app = screen("team", setupWithThreeItems());
  button(app.render(), "Finish setup").props.onClick();
  assert.equal(app.routes.at(-1), "/onboarding?step=services");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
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
  assert.equal(app.routes.at(-1), "/onboarding?step=branding");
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
  for (const step of ["tables", "services", "service", "billing", "team", "test", "review"]) {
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
  const initial = setupWithThreeItems();
  initial.service.days[0].to = initial.service.days[0].from;
  const app = screen("service", initial);
  button(app.render(), "Next").props.onClick();
  assert.equal(app.routes.length, 0);
  assert.ok(component(app.render(), "AuthValidationSummary").props.errors["day-0-to"]);
  assert.ok(component(app.render(), "ManualServiceSettings"));
});

test("same hours copies the first open day and syncs edits until switched off", () => {
  const initial = setupWithThreeItems();
  initial.service.days[0].open = false;
  initial.service.days[1].from = "11:00";
  initial.service.days[1].to = "01:00";
  const app = screen("service", initial, undefined, true);
  const toggle = () => nodes(app.render(), (node) => node.props?.id === "setup-same-hours")[0];
  const picker = () =>
    nodes(app.render(), (node) => node.props?.title === "Wednesday opening time")[0];

  assert.equal(toggle().props.checked, false);
  toggle().props.onCheckedChange(true);
  assert.equal(toggle().props.checked, true);
  const days = () => setup.readManualSetupDraft().value.service.days;
  assert.ok(days().every((day) => day.from === "11:00" && day.to === "01:00"));
  assert.equal(days()[0].open, false);

  picker().props.onConfirm({ hours: 12, minutes: 30 });
  app.render();
  assert.ok(days().every((day) => day.from === "12:30"));
  toggle().props.onCheckedChange(false);
  picker().props.onConfirm({ hours: 13, minutes: 0 });
  app.render();
  assert.equal(days()[2].from, "13:00");
  assert.equal(days()[1].from, "12:30");
});

test("the restaurant timezone can change within its country without changing weekly hours", () => {
  const initial = setupWithThreeItems();
  initial.service.timezone = "America/New_York";
  const app = screen("service", initial, undefined, true, "US");
  const select = () => component(app.render(), "Select");
  assert.equal(select().props.value, "America/New_York");
  select().props.onValueChange("Europe/London");
  assert.equal(select().props.value, "America/New_York");
  select().props.onValueChange("America/Los_Angeles");
  assert.equal(select().props.value, "America/Los_Angeles");
  const saved = setup.readManualSetupDraft().value.service;
  assert.equal(saved.timezone, "America/Los_Angeles");
  assert.deepEqual(saved.days, initial.service.days);
});

test("tables step requires two tables only when table service is enabled", () => {
  const initial = setupWithThreeItems();
  const app = screen("tables", { ...initial, tables: [] });
  const next = () => button(app.render(), "Next");
  const change = (patch) =>
    component(app.render(), "ManualTablesSetup").props.update((value) => ({ ...value, ...patch }));

  assert.equal(next().props.disabled, true);
  change({ tables: initial.tables.slice(0, 1) });
  assert.equal(next().props.disabled, true);
  next().props.onClick();
  assert.equal(app.routes.length, 0);
  change({ tables: initial.tables });
  assert.equal(next().props.disabled, false);
  change({ tables: initial.tables.slice(0, 1) });
  assert.equal(next().props.disabled, true);
  change({ tableService: false, tables: [] });
  assert.equal(next().props.disabled, false);
  next().props.onClick();
  assert.equal(app.routes.at(-1), "/onboarding?step=services");

  const incomplete = screen("service", { ...initial, tables: initial.tables.slice(0, 1) });
  assert.ok(component(incomplete.render(), "ManualTablesSetup"));
  assert.equal(incomplete.routes.at(-1), "/onboarding?step=tables");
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

test("the QR dialog opens the selected table in this tab and preserves incomplete setup", () => {
  const initial = setupWithThreeItems();
  initial.tables = initial.tables.slice(0, 1);
  const [table] = initial.tables;
  const app = screen("tables", initial);
  component(app.render(), "ManualTablesSetup").props.onTestTable(table.id);
  assert.equal(app.routes.at(-1), setup.tableSetupTestPath(table.id));
  const tree = app.render();
  const walkthrough = nodes(tree, (node) => node.type?.name === "TestWalkthrough")[0];
  assert.equal(walkthrough.props.tableId, table.id);
  assert.match(content(walkthrough.type(walkthrough.props)), /Set up tables/);
  assert.equal(button(tree, "Back to tables").props.render.props.href, "/onboarding?step=tables");
});

test("planning Razorpay saves only payment intent and reveals blank, disabled credentials", () => {
  const app = screen("billing", setupWithThreeItems(), undefined, true);
  const byId = (tree, id) => nodes(tree, (node) => node.props?.id === id)[0];
  const initial = app.render();
  assert.equal(byId(initial, "setup-payment").props.checked, true);
  assert.equal(byId(initial, "setup-razorpay-key-id"), undefined);

  byId(initial, "setup-online").props.onCheckedChange(true);
  const planned = app.render();
  assert.equal(byId(planned, "setup-online").props.checked, true);
  assert.equal(content(byId(planned, "setup-razorpay-status")), "Not connected");
  for (const id of ["setup-razorpay-key-id", "setup-razorpay-key-secret"]) {
    const { value, disabled } = byId(planned, id).props;
    assert.equal(value, "");
    assert.equal(disabled, true);
  }
  assert.deepEqual(Object.keys(setup.readManualSetupDraft().value.billing), [
    "counter",
    "online",
    "taxMode",
    "taxName",
    "taxRate",
    "serviceCharge",
  ]);
  assert.equal(setup.readManualSetupDraft().value.billing.online, true);

  byId(planned, "setup-online").props.onCheckedChange(false);
  assert.equal(byId(app.render(), "setup-razorpay-key-id"), undefined);
  assert.equal(setup.readManualSetupDraft().value.billing.online, false);
});
