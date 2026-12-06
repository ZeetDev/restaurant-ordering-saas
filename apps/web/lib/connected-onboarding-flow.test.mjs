import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import { NodeChangeset } from "@xyflow/react";
import ts from "typescript";

import * as locales from "../data/static/business-locales.ts";
import * as businessFixtures from "../data/static/business-setup.ts";
import { guestServiceTemplates } from "../data/static/guest-services.ts";
import * as manualFixtures from "../data/static/manual-setup.ts";
import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";
import {
  businessTypeIcons,
  emptyOnboardingBusinessDetails,
} from "../data/static/onboarding-business-details.ts";
import { reviewedBranding, testLogo } from "../data/static/onboarding-test-fixtures.mjs";
import { themeColors } from "../data/static/theme-options.ts";

import { validateLiveCredentials } from "./auth/validation.ts";
import * as businessCanvas from "./business-choice-canvas.ts";
import * as businessMenuOptions from "./business-menu-options.ts";
import * as businessMoney from "./business-money.ts";
import * as businessSetup from "./business-setup.ts";
import * as guestServices from "./guest-services.ts";
import * as manualMenu from "./manual-menu-list.ts";
import * as setup from "./manual-setup-preview.ts";
import * as tableList from "./manual-table-list.ts";
import { formatMenuJson } from "./menu-json-format.ts";
import * as detailsValidation from "./onboarding-business-details.ts";
const require = createRequire(import.meta.url);
const { emptyBusinessMenuDraft } = businessFixtures;
const savedDrafts = new Map();
Object.defineProperty(globalThis, "sessionStorage", {
  configurable: true,
  value: {
    getItem: (key) => savedDrafts.get(key) ?? null,
    setItem: (key, value) => savedDrafts.set(key, value),
  },
});
function nodes(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => nodes(child, predicate));
  if (!node || typeof node !== "object") return [];
  return [
    ...(predicate(node) ? [node] : []),
    ...nodes(node.props?.children, predicate),
    ...nodes(node.props?.render, predicate),
  ];
}
function content(node) {
  if (Array.isArray(node)) return node.map(content).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? content(node.props?.children) : "";
}
function mount(file, name, props = {}, modules = {}) {
  const slots = [],
    effects = [],
    routes = [],
    snackbars = [],
    appliedColors = [];
  let themeColor = "#6750A4";
  let cursor = 0;
  const exports = {};
  const source = readFileSync(new URL(`../components/owner/${file}.tsx`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  runInNewContext(compiled, {
    exports,
    crypto,
    URL,
    document: modules.document,
    Element: modules.Element,
    window: modules.window,
    requestAnimationFrame: (fn) => fn(),
    require: function requireModule(specifier) {
      if (specifier in modules) return modules[specifier];
      if (specifier === "./owner-onboarding-shell") {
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
      if (specifier === "react/jsx-runtime") return require(specifier);
      if (specifier === "react")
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
          useId: () => "test-id",
          useCallback: (callback) => callback,
          useMemo: (calculate) => calculate(),
          useEffect(fn) {
            effects.push(fn);
          },
          useLayoutEffect(fn) {
            effects.push(fn);
          },
          useEffectEvent: (callback) => callback,
          useSyncExternalStore: () => true,
        };
      if (specifier === "next/navigation")
        return {
          useRouter: () => ({
            push: (path) => routes.push(path),
            replace: (path) => routes.push(path),
          }),
        };
      if (specifier.endsWith("/haptics"))
        return { hapticFeedback() {}, useHaptics: () => ({ feedback() {} }) };
      if (specifier === "@workspace/ui/components/m3e/m3-theme-provider")
        return {
          useM3Theme: () => ({
            theme: { source: { primary: themeColor } },
            setSeedColor(color) {
              themeColor = color;
              appliedColors.push(color);
            },
          }),
        };
      if (specifier === "@workspace/ui/components/m3e/sonner") {
        const notify = (message) => snackbars.push(message);
        return { toast: { info: notify, success: notify, error: notify } };
      }
      if (specifier === "@/lib/deployment-mode") return { localDemoMode: false };
      if (specifier === "@/lib/manual-setup-preview") return setup;
      if (specifier === "@/lib/manual-menu-list") return manualMenu;
      if (specifier === "@/lib/manual-table-list") return tableList;
      if (specifier === "@/lib/business-setup") return businessSetup;
      if (specifier === "@/lib/business-choice-canvas") return businessCanvas;
      if (specifier === "@/lib/business-menu-options") return businessMenuOptions;
      if (specifier === "@/data/static/business-setup") return businessFixtures;
      if (specifier === "@/data/static/menu-categories") return { menuCategoryGroups: {} };
      if (specifier === "@/lib/onboarding-business-details") return detailsValidation;
      if (specifier === "@/lib/auth/validation") return { validateLiveCredentials };
      if (specifier === "@/lib/business-money") return businessMoney;
      if (specifier === "@/lib/use-owner-setup")
        return { useOwnerSetup: () => ({ state: null, ready: true }) };
      if (specifier === "@/data/static/manual-setup") return manualFixtures;
      if (specifier === "@/data/static/theme-options") return { themeColors };
      if (specifier === "@/data/static/business-locales") return locales;
      if (specifier === "@/data/static/onboarding-business-details")
        return { emptyOnboardingBusinessDetails, businessTypeIcons };
      if (specifier.endsWith("auth-snackbar"))
        return { AuthValidationSummary: "AuthValidationSummary", authSnackbar() {} };
      if (specifier.endsWith("auth-field"))
        return {
          AuthField: "AuthField",
          AuthActionError: "AuthActionError",
          fieldDescription: () => undefined,
        };
      if (specifier === "next/link") return { __esModule: true, default: "Link" };
      if (specifier === "next/dynamic")
        return { __esModule: true, default: () => "BusinessMenuChoiceCanvas" };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  return {
    routes,
    snackbars,
    appliedColors,
    render() {
      cursor = 0;
      effects.length = 0;
      let tree = exports[name](props);
      while (typeof tree?.type === "function") tree = tree.type(tree.props);
      effects.splice(0).forEach((fn) => fn());
      return tree;
    },
  };
}
const component = (app, type) => nodes(app.render(), (node) => node.type === type)[0];
const button = (app, text) =>
  nodes(app.render(), (node) => node.type === "Button" && content(node) === text)[0];
const fill = (app, type, id, value) =>
  nodes(app.render(), (node) => node.type === type && node.props.id === id)[0].props.onChange({
    target: { value },
  });
const submit = (app) => component(app, "form").props.onSubmit({ preventDefault() {} });
const manual = (step) =>
  mount("manual-setup-onboarding", "ManualSetupOnboarding", { requestedStep: step });
function reset(branding = reviewedBranding) {
  savedDrafts.clear();
  setup.writeBusinessDetailsDraft({
    ...emptyOnboardingBusinessDetails,
    branding: branding ?? undefined,
  });
  setup.writeManualSetupDraft(setup.freshManualSetup());
}

function mountChoiceCanvas() {
  let currentNodes;
  let saved;
  const published = [];
  const fits = [];
  class CanvasTarget {
    constructor(editable = false) {
      this.editable = editable;
    }
    closest() {
      return this.editable ? this : null;
    }
    matches() {
      return this.editable;
    }
  }
  const props = {
    groups: margheritaMenuExample.details.optionGroups,
    currency: "INR",
    errors: {},
    itemName: "Margherita",
    basePrice: "155",
    startingPrice: null,
    reviewRequest: 0,
    onChange(...change) {
      published.push(change);
      props.groups = change[0];
    },
    initialCanvas: {
      conditions: [
        {
          id: "condition",
          when: {
            match: "all",
            conditions: [{ groupId: "size", choiceId: "medium", operator: "selected" }],
          },
        },
      ],
      actions: [
        {
          id: "action",
          ruleId: "show-toppings",
          kind: "showGroup",
          groupId: "veg-toppings",
          conditionId: "condition",
          changes: [],
        },
      ],
    },
  };
  const app = mount("business-menu-choice-canvas", "BusinessMenuChoiceCanvas", props, {
    Element: CanvasTarget,
    window: { matchMedia: () => ({ matches: true }), setTimeout() {} },
    "@xyflow/react": {
      ReactFlow: "ReactFlow",
      ReactFlowProvider: ({ children }) => children,
      BackgroundVariant: { Dots: "dots" },
      MarkerType: { ArrowClosed: "arrowclosed" },
      SelectionMode: { Partial: "partial" },
      ConnectionLineType: { SmoothStep: "smoothstep" },
      useKeyPress: () => false,
      useReactFlow: () => ({
        setNodes: (update) => (currentNodes = update(currentNodes)),
        fitView: (options) => fits.push(options),
        getNodesBounds: () => ({ y: 180, height: 600 }),
      }),
    },
    "./business-menu-canvas-layout": {
      canvasLayoutKey: () => "test-layout",
      readCanvasLayout: () => ({}),
      saveCanvasLayout: (_key, _graph, positions) => (saved = positions),
    },
    "./business-menu-canvas-node": {
      canvasStep: {
        group: { label: "Choice group" },
        condition: { label: "Condition" },
        action: { label: "Action" },
      },
    },
    "./business-menu-group-fields": {
      BusinessMenuGroupFields: "BusinessMenuGroupFields",
      groupName: (group) => group.name,
      choiceName: (choice) => choice.label,
    },
  });
  const { defaultNodes, onNodesChange, onNodeDragStop } = component(app, "ReactFlow").props;
  currentNodes = defaultNodes;
  return {
    app,
    props,
    published,
    fits,
    CanvasTarget,
    onNodesChange,
    onNodeDragStop,
    get currentNodes() {
      return currentNodes;
    },
    set currentNodes(next) {
      currentNodes = next;
    },
    get saved() {
      return saved;
    },
  };
}

test("choice canvas cards keep their measurements during drag and save the dropped positions", () => {
  const canvas = mountChoiceCanvas();
  const { app, props, onNodesChange, onNodeDragStop } = canvas;
  const measured = { width: 336, height: 240 };
  canvas.currentNodes = canvas.currentNodes.map((node) => ({ ...node, measured }));
  const dragged = ["group", "condition", "action"].map((kind) => {
    const node = canvas.currentNodes.find(({ data }) => data.kind === kind);
    assert.ok(node, `Missing ${kind} card`);
    return node;
  });
  const move = (dragging, distance) => {
    const changes = new NodeChangeset(
      dragged.map(({ id, position }) => ({
        id,
        type: "position",
        position: { x: position.x + distance, y: position.y },
        dragging,
      })),
    );
    canvas.currentNodes = changes.applyTo(canvas.currentNodes);
    onNodesChange(changes);
  };

  move(true, 30);
  const duringDrag = canvas.currentNodes;
  props.itemName = "Pizza Margherita";
  component(app, "ReactFlow");
  for (const before of duringDrag) {
    const current = canvas.currentNodes.find(({ id }) => id === before.id);
    assert.equal(current.measured, measured);
    assert.equal(current.dragging, before.dragging);
    assert.deepEqual(current.position, before.position);
  }
  assert.equal(canvas.saved, undefined);

  move(false, 60);
  const dropped = canvas.currentNodes.filter(({ dragging }) => dragging === false);
  onNodeDragStop(null, dropped[0], dropped);
  component(app, "ReactFlow");
  for (const node of dropped) {
    assert.deepEqual(canvas.saved[node.id], node.position);
    assert.deepEqual(canvas.currentNodes.find(({ id }) => id === node.id).position, node.position);
  }

  move(undefined, 65);
  component(app, "ReactFlow");
  for (const { id, position } of dragged) {
    assert.equal(canvas.currentNodes.find((node) => node.id === id).position.x, position.x + 65);
  }
});

test("canvas shortcuts respect text editing and require confirmation before deleting all", () => {
  const { app, published, CanvasTarget, props } = mountChoiceCanvas();
  const selection = () => component(app, "BusinessMenuCanvasSelectionMenu")?.props;
  const key = (event) => {
    let handled = false;
    const canvas = nodes(app.render(), (node) => node.props?.["aria-keyshortcuts"])[0];
    canvas.props.onKeyDown({
      currentTarget: { contains: () => true },
      target: new CanvasTarget(),
      preventDefault: () => (handled = true),
      stopPropagation() {},
      ...event,
    });
    return handled;
  };
  assert.equal(component(app, "ReactFlow").props.deleteKeyCode, null);
  assert.equal(key({ key: "a", ctrlKey: true, target: new CanvasTarget(true) }), false);
  assert.equal(selection().count, 0);
  assert.equal(key({ key: "a", metaKey: true }), true);
  assert.equal(selection().allSelected, true);
  assert.equal(key({ key: "Delete", target: new CanvasTarget(true) }), false);
  assert.equal(key({ key: "Delete" }), true);
  assert.equal(component(app, "AlertDialog").props.open, true);
  assert.equal(published.length, 0);
  component(app, "AlertDialog").props.onOpenChange(false);
  assert.equal(selection().allSelected, true);
  assert.equal(key({ key: "Escape" }), true);
  assert.equal(selection().count, 0);

  selection().onSelectAll();
  selection().onDelete();
  component(app, "AlertDialogAction").props.onClick();
  assert.equal(published.length, 1);
  assert.equal(app.snackbars.at(-1), "Selected cards deleted.");
  assert.equal(props.groups.length, 0);
  assert.match(content(app.render()), /You can skip this tab for items without choices/);
  assert.equal(published[0][1].conditions.length, 0);
  assert.equal(published[0][1].actions.length, 0);
  assert.equal(selection(), undefined);
});

test("pick multiple toggles cards and connections and fits the chosen items", () => {
  const canvas = mountChoiceCanvas();
  const { app, fits } = canvas;
  const selection = () => component(app, "BusinessMenuCanvasSelectionMenu").props;
  const flow = () => component(app, "ReactFlow").props;
  selection().onPick(true);
  assert.equal(flow().elementsSelectable, false);
  flow().onNodeClick(null, { id: "action" });
  assert.equal(selection().canEdit, true);
  const [connection] = flow().edges;
  flow().onEdgeClick(null, connection);
  assert.equal(selection().count, 2);
  assert.equal(selection().canEdit, false);
  selection().onFit();
  assert.deepEqual(
    new Set(Array.from(fits[0].nodes, ({ id }) => id)),
    new Set(["action", connection.source, connection.target]),
  );
  flow().onNodeClick(null, { id: "action" });
  assert.equal(selection().count, 1);
  selection().onClear();
  assert.equal(selection().count, 0);
  assert.equal(flow().elementsSelectable, true);
});

function canvasHistoryButton(app, direction) {
  return nodes(app.render(), (node) => node.props?.["aria-label"] === `${direction} canvas edit`)[0]
    .props;
}

test("a choice group duplicates into the draft without its rules and supports undo and redo", () => {
  const canvas = mountChoiceCanvas();
  const { app, props, published } = canvas;
  const menu = () => component(app, "BusinessMenuCanvasSelectionMenu").props;
  const flow = () => component(app, "ReactFlow").props;
  const select = (groupId) => {
    flow().onNodesChange(
      new NodeChangeset(
        canvas.currentNodes.map(({ id }) => ({
          id,
          type: "select",
          selected: id === businessCanvas.canvasGroupId(groupId),
        })),
      ),
    );
  };
  select("size");
  assert.match(menu().duplicateIssue, /Only one group/);
  const sizeGroupCount = props.groups.length;
  menu().onDuplicate();
  assert.equal(published.length, 0);

  select("veg-toppings");
  assert.equal(menu().duplicateIssue, undefined);
  menu().onDuplicate();
  const duplicate = props.groups.at(-1);
  assert.equal(props.groups.length, sizeGroupCount + 1);
  assert.match(duplicate.name, /\(copy\)$/);
  assert.equal(duplicate.visibility, undefined);
  assert.equal(published[0][1], props.initialCanvas);
  assert.equal(component(app, "BusinessMenuGroupFields").props.group.id, duplicate.id);
  assert.match(app.snackbars.at(-1), /Rules stay with the original group/);

  canvasHistoryButton(app, "Undo").onClick();
  assert.equal(props.groups.length, sizeGroupCount);
  canvasHistoryButton(app, "Redo").onClick();
  assert.equal(props.groups.at(-1).id, duplicate.id);
});

test("canvas history restores a dropped card and a deleted diagram as separate edits", () => {
  const canvas = mountChoiceCanvas();
  const { app, props, published } = canvas;
  const flow = () => component(app, "ReactFlow").props;
  const menu = () => component(app, "BusinessMenuCanvasSelectionMenu").props;
  const groupIds = props.groups.map(({ id }) => id);
  const { id, position } = canvas.currentNodes[0];
  assert.equal(canvasHistoryButton(app, "Undo").disabled, true);
  const sendPosition = (x, dragging) => {
    const change = new NodeChangeset([
      { type: "position", id, position: { ...position, x }, dragging },
    ]);
    canvas.currentNodes = change.applyTo(canvas.currentNodes);
    flow().onNodesChange(change);
  };
  sendPosition(position.x + 15, true);
  sendPosition(position.x + 25, true);
  assert.equal(canvasHistoryButton(app, "Undo").disabled, true);
  sendPosition(position.x + 50, false);
  assert.equal(canvasHistoryButton(app, "Undo").disabled, false);

  menu().onSelectAll();
  menu().onDelete();
  component(app, "AlertDialogAction").props.onClick();
  assert.equal(props.groups.length, 0);

  canvasHistoryButton(app, "Undo").onClick();
  flow();
  assert.equal(app.snackbars.at(-1), "Change undone.");
  assert.deepEqual(
    Array.from(props.groups, ({ id }) => id),
    groupIds,
  );
  assert.equal(flow().edges.length, 2);
  assert.equal(canvas.currentNodes[0].position.x, position.x + 50);

  canvasHistoryButton(app, "Undo").onClick();
  flow();
  assert.equal(canvas.currentNodes[0].position.x, position.x);
  assert.equal(canvasHistoryButton(app, "Undo").disabled, true);

  canvasHistoryButton(app, "Redo").onClick();
  flow();
  assert.equal(canvas.currentNodes[0].position.x, position.x + 50);
  canvasHistoryButton(app, "Redo").onClick();
  assert.equal(props.groups.length, 0);
  assert.equal(published[0][1].conditions.length, 0);
  assert.equal(canvasHistoryButton(app, "Redo").disabled, true);
});

test("canvas undo groups field changes, preserves text shortcuts and discards redo after a new edit", () => {
  const { app, props, CanvasTarget, currentNodes } = mountChoiceCanvas();
  const workspace = () =>
    nodes(app.render(), (node) => node.props?.["aria-label"] === "Customer choices canvas")[0]
      .props;
  const target = new CanvasTarget(true);
  function key(event) {
    let handled = false;
    workspace().onKeyDown({
      currentTarget: { contains: () => true },
      target: new CanvasTarget(),
      nativeEvent: { isComposing: false },
      preventDefault: () => (handled = true),
      ...event,
    });
    return handled;
  }
  const firstName = props.groups[0].name;
  currentNodes[0].data.onEdit(currentNodes[0].id);
  const typeName = (name) => {
    workspace().onChangeCapture({ target });
    component(app, "BusinessMenuGroupFields").props.onUpdate({ name });
    workspace().onChange();
  };
  typeName("S");
  typeName("Sizes");
  workspace().onBlurCapture({ target });
  assert.equal(key({ key: "z", ctrlKey: true, target }), false);
  assert.equal(props.groups[0].name, "Sizes");
  assert.equal(key({ key: "z", ctrlKey: true }), true);
  assert.equal(props.groups[0].name, firstName);
  assert.equal(canvasHistoryButton(app, "Undo").disabled, true);
  assert.equal(key({ key: "Z", metaKey: true, shiftKey: true }), true);
  assert.equal(props.groups[0].name, "Sizes");
  key({ key: "z", metaKey: true });
  assert.equal(key({ key: "y", ctrlKey: true }), true);
  assert.equal(props.groups[0].name, "Sizes");
  key({ key: "z", ctrlKey: true });
  typeName("Portions");
  assert.equal(canvasHistoryButton(app, "Redo").disabled, true);
  assert.equal(props.groups[0].name, "Portions");
});

test("a menu editor can add and edit conditions from different groups", () => {
  const props = {
    earlierGroups: [
      { id: "size", name: "Size", choices: [{ id: "large", label: "Large" }] },
      { id: "drink", name: "Drinks", choices: [{ id: "tea", label: "Iced tea" }] },
    ],
    prefix: "setup-group-2-visibility",
    allowAlways: true,
    visibility: undefined,
    onChange(next) {
      props.visibility = next;
    },
  };
  const app = mount("business-menu-visibility", "BusinessMenuConditions", props);
  const choose = (value, next) =>
    nodes(
      app.render(),
      (node) => node.type === "Select" && node.props.value === value,
    )[0].props.onValueChange(next);
  choose("always", "all");
  choose(null, "large");
  choose("selected", "notSelected");
  choose(null, "tea");
  assert.equal(props.visibility.match, "all");
  assert.deepEqual(
    Array.from(props.visibility.conditions, (condition) => condition.groupId),
    ["size", "drink"],
  );
  assert.equal(props.visibility.conditions[0].operator, "notSelected");
  choose("all", "any");
  assert.equal(props.visibility.conditions.length, 2);
  choose("any", "always");
  assert.equal(props.visibility, undefined);
});

test("the menu editor starts closed and supports resuming, canceling and discarding drafts", () => {
  const props = {
    value: { ...setup.freshManualSetup(), editingId: "item-a" },
    currency: "GBP",
    errors: {},
    setErrors() {},
    onValidation() {},
    update(change) {
      props.value = change(props.value);
    },
  };
  const app = mount("manual-setup-inventory", "ManualMenuSetup", props);
  const editor = () => component(app, "BusinessMenuEditor");
  assert.equal(editor().props.open, false);
  button(app, "Resume item draft").props.onClick();
  assert.equal(editor().props.open, true);
  editor().props.onClose();
  assert.equal(editor().props.open, false);
  assert.equal(props.value.editingId, "item-a");
  button(app, "Resume item draft").props.onClick();
  editor().props.onCancel();
  assert.equal(editor().props.open, false);
  assert.equal(props.value.editingId, null);
  button(app, "Create item").props.onClick();
  assert.equal(editor().props.open, true);
  props.value = { ...props.value, menuDraft: { ...props.value.menuDraft, name: "Draft" } };
  editor().props.onClose();
  button(app, "Discard unsaved item").props.onClick();
  button(app, "Discard item").props.onClick();
  assert.equal(editor().props.draft.name, "");
});

test("invalid item submission keeps the editor open and a valid item appears in the menu", () => {
  const props = {
    value: setup.freshManualSetup(),
    currency: "GBP",
    errors: {},
    setErrors(errors) {
      props.errors = errors;
    },
    onValidation() {},
    update(change) {
      props.value = change(props.value);
    },
  };
  const app = mount("manual-setup-inventory", "ManualMenuSetup", props);
  const editor = () => component(app, "BusinessMenuEditor");
  button(app, "Create item").props.onClick();
  editor().props.onSave(editor().props.draft);
  assert.equal(editor().props.open, true);
  assert.ok(props.errors.name);
  assert.equal(props.value.menu.length, 0);
  editor().props.onChange({
    ...editor().props.draft,
    name: "Iced tea",
    category: "Drinks",
    price: "4.50",
  });
  editor().props.onSave(editor().props.draft);
  assert.equal(Object.keys(props.errors).length, 0, JSON.stringify(props.errors));
  assert.equal(editor().props.open, false);
  assert.equal(props.value.menu.length, 1);
  assert.equal(props.value.menu[0].price, 4.5);
  assert.equal(component(app, "ManualMenuList").props.value.menu[0].name, "Iced tea");
});

test("menu filters scope bulk selection and category changes to the shown items", () => {
  const imported = setup.importSetupMenu(
    setup.freshManualSetup(),
    JSON.stringify({
      items: [
        { name: "Mint tea", category: "Drinks", price: "3", details: { tags: ["Herbal"] } },
        { name: "Lemonade", category: "Drinks", price: "5" },
        { name: "Mint cake", category: "Desserts", price: "7" },
      ],
    }),
    "GBP",
  );
  assert.equal(imported.ok, true);
  const props = {
    value: imported.value,
    currency: "GBP",
    update(change) {
      props.value = change(props.value);
    },
    onEdit() {},
    onRemove() {},
  };
  const app = mount("manual-menu-list", "ManualMenuList", props);
  const search = component(app, "Input");
  search.props.onChange({ currentTarget: { value: "mint herbal" } });
  const rows = () => nodes(app.render(), (node) => node.type === "ManualMenuListRows");
  assert.equal(rows()[0].props.items.length, 1);
  assert.equal(rows()[0].props.items[0].name, "Mint tea");
  component(app, "Checkbox").props.onCheckedChange(true);
  const action = (label) =>
    nodes(app.render(), (node) => node.type === "DropdownMenuItem" && content(node) === label)[0];
  action("Mark sold out").props.onClick();
  assert.equal(props.value.menu[0].details.available, false);
  assert.equal(props.value.menu[1].details.available, true);
  assert.equal(props.value.menu[2].details.available, true);
  const selects = () => nodes(app.render(), (node) => node.type === "Select");
  selects()[1].props.onValueChange("available");
  assert.equal(rows().length, 0);
  selects()[1].props.onValueChange("sold-out");
  assert.equal(rows()[0].props.items[0].name, "Mint tea");
  component(app, "Checkbox").props.onCheckedChange(true);
  action("Change category").props.onClick();
  selects().at(-1).props.onValueChange("Desserts");
  button(app, "Move items").props.onClick();
  assert.equal(props.value.menu[0].category, "Desserts");
  assert.deepEqual(props.value.menu[0].details.categories, ["Desserts"]);
  assert.equal(props.value.menu[1].category, "Drinks");
  button(app, "Clear filters").props.onClick();
  component(app, "FilterChip").props.onPressedChange(true);
  selects()[2].props.onValueChange("price-desc");
  assert.deepEqual(
    rows().map(({ props }) => [
      props.category,
      props.items.map(({ name }) => name),
      props.canReorder,
    ]),
    [
      ["Desserts", ["Mint cake", "Mint tea"], false],
      ["Drinks", ["Lemonade"], false],
    ],
  );
  selects()[2].props.onValueChange("menu");
  assert.equal(rows()[0].props.canReorder, true);
  rows()[0].props.onReorder(
    rows()[0]
      .props.items.map(({ id }) => id)
      .reverse(),
  );
  const saved = setup.manualSetupSchema.parse(JSON.parse(JSON.stringify(props.value)));
  assert.deepEqual(
    saved.menu.map(({ name }) => name),
    ["Mint cake", "Lemonade", "Mint tea"],
  );
  assert.equal(saved.menu[2].category, "Desserts");
  assert.equal(saved.menu[2].details.available, false);
});

test("bulk removal only commits after confirmation and clears the removed item's edit draft", () => {
  const imported = setup.importSetupMenu(
    setup.freshManualSetup(),
    JSON.stringify({
      items: [
        { name: "Tea", category: "Drinks", price: "3" },
        { name: "Coffee", category: "Drinks", price: "4" },
        { name: "Lemonade", category: "Drinks", price: "5" },
      ],
    }),
    "GBP",
  );
  assert.equal(imported.ok, true);
  const [tea, coffee] = imported.value.menu;
  const props = {
    value: {
      ...imported.value,
      editingId: tea.id,
      menuDraft: { ...emptyBusinessMenuDraft, name: "Tea" },
    },
    currency: "GBP",
    errors: {},
    update(change) {
      props.value = change(props.value);
    },
  };
  const app = mount("manual-setup-inventory", "ManualMenuSetup", props);
  component(app, "ManualMenuList").props.onRemove([tea.id, coffee.id]);
  assert.equal(props.value.menu.length, 3);
  button(app, "Cancel").props.onClick();
  assert.equal(props.value.menu.length, 3);
  component(app, "ManualMenuList").props.onRemove([tea.id, coffee.id]);
  button(app, "Remove items").props.onClick();
  assert.deepEqual(
    props.value.menu.map(({ name }) => name),
    ["Lemonade"],
  );
  assert.equal(props.value.editingId, null);
  assert.equal(props.value.menuDraft.name, "");
});

test("guest-service search keeps an unlabeled preset group separate from the create option", () => {
  const app = mount("business-menu-category-field", "BusinessMenuCategoryField", {
    id: "guest-service-name",
    value: "",
    kind: "service",
    groups: [{ label: "", items: ["Water refill"] }],
  });
  component(app, "Combobox").props.onInputValueChange("Water", { reason: "input-change" });
  const { items } = component(app, "Combobox").props;
  const renderGroup = component(app, "ComboboxList").props.children;
  assert.equal(items.length, 2);
  assert.notEqual(renderGroup(items[0], 0).key, renderGroup(items[1], 1).key);
  assert.equal(items[0].items[0], "Water refill");
  assert.equal(items[1].items[0], "Water");
});

test("the service editor saves picker glyphs and supports clearing the icon", () => {
  const service = {
    ...guestServiceTemplates[0],
    image: "data:image/png;base64,AAAA",
  };
  const props = {
    value: { ...setup.freshManualSetup(), guestServices: { enabled: true, services: [service] } },
    errors: {},
    update(change) {
      props.value = change(props.value);
    },
  };
  const app = mount("manual-guest-services", "ManualGuestServices", props, {
    "@/lib/guest-services": guestServices,
    "@/data/static/guest-services": { guestServiceTemplates },
  });
  const picker = () => component(app, "IconPicker");
  button(app, "Edit").props.onClick({ currentTarget: {} });
  assert.equal(picker().props.value, null);
  assert.equal(component(app, "Select"), undefined);
  assert.ok(button(app, "Replace image"));

  const selectedIcon = "material-symbols:local-cafe-rounded";
  picker().props.onValueChange(selectedIcon);
  assert.equal(picker().props.value, selectedIcon);
  assert.equal(props.value.guestServices.services[0], service);
  submit(app);
  const saved = () => props.value.guestServices.services[0];
  assert.equal(saved().icon, selectedIcon);
  assert.equal(saved().image, undefined);
  assert.equal(saved().artwork, null);

  button(app, "Edit").props.onClick({ currentTarget: {} });
  picker().props.onValueChange(null);
  submit(app);
  assert.equal(saved().icon, null);
});

test("table editor keeps both fields and row actions together while preserving table identity", () => {
  const row = { id: crypto.randomUUID(), number: "12", seats: "4" };
  const trigger = {};
  const previews = [];
  const props = {
    rows: [row],
    errors: {},
    disabled: false,
    onChange(rows) {
      props.rows = rows;
    },
    onPreviewQr(...args) {
      previews.push(args);
    },
  };
  const app = mount("business-table-editor", "BusinessTableEditor", props);
  const tableRow = component(app, "li");
  const controls = nodes(tableRow, (node) => node.type === "Input" || node.type === "Button");
  assert.deepEqual(
    controls.map(({ props }) => props["aria-label"]),
    ["Table number, row 1", "Capacity, row 1", "QR code for table 12", "Remove table 12"],
  );
  controls[0].props.onChange({ currentTarget: { value: "18" } });
  const updatedRow = component(app, "li");
  const [qr, remove] = nodes(updatedRow, (node) => node.type === "Button");
  qr.props.onClick({ currentTarget: trigger });
  assert.equal(previews[0][0].id, row.id);
  assert.equal(previews[0][0].number, "18");
  assert.equal(previews[0][1], trigger);
  remove.props.onClick();
  assert.equal(props.rows.length, 0);
  button(app, "Add a table").props.onClick();
  assert.equal(props.rows[0].number, "1");
});

test("table setup prints QR codes, adds unused numbers in bulk, and fixes duplicates", async () => {
  const existing = { id: crypto.randomUUID(), number: "2", seats: "4" };
  const openedTests = [];
  const props = {
    value: { ...setup.freshManualSetup(), tables: [existing] },
    errors: {},
    update(change) {
      props.value = change(props.value);
    },
    setErrors(errors) {
      props.errors = errors;
    },
    onTestTable(tableId) {
      openedTests.push(tableId);
    },
  };
  const prints = [];
  const downloads = [];
  const encoded = [];
  const focused = [];
  const body = {};
  const qrImage = "data:image/png;base64,cXI=";
  const app = mount("manual-setup-inventory", "ManualTablesSetup", props, {
    window: { location: { origin: "https://example.test" }, print: () => prints.push("print") },
    document: {
      body,
      getElementById: (id) => ({ focus: () => focused.push(id) }),
      createElement: () => ({
        click() {
          downloads.push({ href: this.href, name: this.download });
        },
      }),
    },
    "react-dom": {
      createPortal(sheet, target) {
        assert.equal(target, body);
        return sheet;
      },
    },
    "./manual-table-print.module.css": { __esModule: true, default: { printSheet: "print-sheet" } },
    qrcode: {
      __esModule: true,
      default: {
        async toDataURL(url) {
          encoded.push(url);
          return qrImage;
        },
      },
    },
  });
  assert.equal(button(app, "Add tables").props.type, "submit");
  fill(app, "OwnerField", "setup-bulkCount", "3");
  fill(app, "OwnerField", "setup-bulkCapacity", "6");
  submit(app);
  assert.deepEqual(
    Array.from(props.value.tables, ({ number, seats }) => [number, seats]),
    [
      ["2", "4"],
      ["1", "6"],
      ["3", "6"],
      ["4", "6"],
    ],
  );
  assert.doesNotMatch(content(app.render()), /Table QR previews/);
  const rows = () => component(app, "BusinessTableEditor").props;
  const editorProps = { ...rows() };
  const tableEditor = mount("business-table-editor", "BusinessTableEditor", editorProps);
  assert.equal(button(tableEditor, "Fix table numbers"), undefined);
  const trigger = {};
  rows().onPreviewQr(existing, trigger);
  assert.equal(component(app, "Dialog").props.open, true);
  assert.equal(button(app, "Print QR").props.disabled, true);
  button(app, "Open test in this tab").props.onClick();
  assert.deepEqual(openedTests, [existing.id]);
  await new Promise(setImmediate);
  assert.equal(new URL(encoded[0]).searchParams.get("table"), existing.id);
  assert.equal(new URL(encoded[0]).searchParams.get("step"), "test");
  assert.equal(component(app, "DialogContent").props.finalFocus.current, trigger);
  const sheet = nodes(app.render(), ({ props }) => props?.className === "print-sheet")[0];
  assert.match(content(sheet), /Table 2.*Preview only/);
  assert.equal(nodes(sheet, (node) => node.props?.src === qrImage).length, 1);
  assert.equal(button(app, "Print QR").props.disabled, false);
  button(app, "Print QR").props.onClick();
  button(app, "Download preview").props.onClick();
  assert.equal(prints.length, 1);
  assert.deepEqual(downloads, [{ href: qrImage, name: "preview-table-2.png" }]);
  button(app, "Close").props.onClick();
  assert.equal(component(app, "Dialog").props.open, false);

  rows().onChange([
    ...props.value.tables,
    { id: crypto.randomUUID(), number: "02", seats: "8" },
    { id: crypto.randomUUID(), number: "3", seats: "10" },
  ]);
  Object.assign(editorProps, rows());
  assert.ok(button(tableEditor, "Fix table numbers"));
  rows().onPreviewQr(existing, trigger);
  assert.equal(props.errors["table-0-number"], "This table number is already in use.");
  assert.equal(focused.at(-1), "setup-table-0-number");
  assert.equal(component(app, "Dialog").props.open, false);

  fill(app, "OwnerField", "setup-bulkCount", "2");
  submit(app);
  assert.deepEqual(
    Array.from(props.value.tables.slice(-2), ({ number }) => number),
    ["5", "6"],
  );

  Object.assign(editorProps, rows());
  const previousRows = props.value.tables;
  button(tableEditor, "Fix table numbers").props.onClick();
  Object.assign(editorProps, rows());
  assert.equal(button(tableEditor, "Fix table numbers"), undefined);
  assert.deepEqual(
    Array.from(props.value.tables, ({ number }) => number),
    ["2", "1", "3", "4", "7", "8", "5", "6"],
  );
  assert.deepEqual(
    Array.from(props.value.tables, ({ id, seats }) => [id, seats]),
    Array.from(previousRows, ({ id, seats }) => [id, seats]),
  );
  assert.deepEqual(businessSetup.validateBusinessTables(props.value.tables), {});
});

test("table management sorts and groups without losing row identity and scopes bulk edits to visible selections", () => {
  const tables = [
    ["12", "4"],
    ["2", "8"],
    ["3", "4"],
    ["7", "0"],
  ].map(([number, seats]) => ({
    id: crypto.randomUUID(),
    number,
    seats,
  }));
  const props = {
    value: { ...setup.freshManualSetup(), tables },
    errors: {},
    update(change) {
      props.value = change(props.value);
    },
    setErrors() {},
  };
  const inventory = mount("manual-setup-inventory", "ManualTablesSetup", props);
  const editorProps = { ...component(inventory, "BusinessTableEditor").props };
  const editor = mount("business-table-editor", "BusinessTableEditor", editorProps);
  const controlsProps = { ...component(editor, "ManualTableList").props };
  const app = mount("manual-table-list", "ManualTableList", controlsProps);
  function refresh() {
    Object.assign(editorProps, component(inventory, "BusinessTableEditor").props);
    Object.assign(controlsProps, component(editor, "ManualTableList").props);
  }
  const inputs = () => nodes(app.render(), (node) => node.type === "Input");
  const selects = () => nodes(app.render(), (node) => node.type === "Select");
  const visibleNumbers = () =>
    inputs()
      .filter(({ props }) => /-number$/.test(props.id ?? ""))
      .map(({ props }) => props.value);
  const groupNames = () =>
    nodes(app.render(), (node) => node.type === "h3" || node.props?.as === "h3").map(content);
  const chip = (text) =>
    nodes(app.render(), (node) => node.type === "FilterChip" && content(node) === text)[0];
  const action = (text) =>
    nodes(app.render(), (node) => node.type === "DropdownMenuItem" && content(node) === text)[0];

  selects()[1].props.onValueChange("number-asc");
  assert.deepEqual(visibleNumbers(), ["2", "3", "7", "12"]);
  assert.equal(inputs().find(({ props }) => props.id === "setup-table-0-number").props.value, "12");
  chip("Group by capacity").props.onPressedChange(true);
  assert.deepEqual(groupNames(), ["4 seats", "8 seats", "Invalid capacity"]);

  const capacityField = () =>
    inputs().find(({ props }) => props.id === "setup-table-0-seats").props;
  capacityField().onFocus();
  capacityField().onChange({ currentTarget: { value: "6" } });
  refresh();
  assert.equal(capacityField().value, "6");
  assert.deepEqual(groupNames(), ["4 seats", "8 seats", "Invalid capacity"]);
  capacityField().onBlur();
  assert.deepEqual(groupNames(), ["4 seats", "6 seats", "8 seats", "Invalid capacity"]);

  selects()[0].props.onValueChange("4");
  assert.deepEqual(visibleNumbers(), ["3"]);
  button(app, "Select tables").props.onClick();
  component(app, "Checkbox").props.onCheckedChange(true);
  action("Change capacity").props.onClick();
  const bulkField = () => component(app, "OwnerField").props;
  bulkField().onChange({ currentTarget: { value: "0" } });
  submit(app);
  assert.match(bulkField().error, /1–100/);
  bulkField().onChange({ currentTarget: { value: "10" } });
  submit(app);
  refresh();
  assert.deepEqual(
    props.value.tables.map(({ id }) => id),
    tables.map(({ id }) => id),
  );
  assert.deepEqual(
    props.value.tables.map(({ seats }) => seats),
    ["6", "8", "10", "0"],
  );
  assert.match(content(app.render()), /No matching tables/);

  button(app, "Clear filters").props.onClick();
  inputs()[0].props.onChange({ currentTarget: { value: "12" } });
  assert.deepEqual(visibleNumbers(), ["12"]);
  button(app, "Clear filters").props.onClick();
  chip("Needs attention").props.onPressedChange(true);
  assert.deepEqual(visibleNumbers(), ["7"]);
  button(app, "Select tables").props.onClick();
  component(app, "Checkbox").props.onCheckedChange(true);
  action("Remove selected").props.onClick();
  component(app, "Dialog").props.onOpenChange(false);
  assert.equal(props.value.tables.length, 4);
  action("Remove selected").props.onClick();
  button(app, "Remove tables").props.onClick();
  refresh();
  assert.deepEqual(
    props.value.tables.map(({ id }) => id),
    tables.slice(0, 3).map(({ id }) => id),
  );
});

test("Quick add formatting preserves JSON tokens and leaves broken syntax for correction", () => {
  const source = '{"price":1e1,"description":"A\\u0020B"}';
  assert.equal(formatMenuJson(source), '{\n  "price": 1e1,\n  "description": "A\\u0020B"\n}');
  assert.equal(formatMenuJson('{"items": [}'), '{"items": [}');
});

test("the JSON editor lints entered text and loads dropped or pasted files for review", async () => {
  const { EditorState } = require("@uiw/react-codemirror");
  const lint = require("@codemirror/lint");
  let lintSource;
  const props = {
    id: "json",
    value: '{"items":[}',
    importErrors: [],
    onChange() {},
  };
  const app = mount("menu-json-editor", "MenuJsonEditor", props, {
    ...Object.fromEntries(
      [
        "@codemirror/lang-json",
        "@codemirror/language",
        "@codemirror/view",
        "@lezer/highlight",
        "@replit/codemirror-indentation-markers",
      ].map((name) => [name, require(name)]),
    ),
    "@codemirror/lint": {
      ...lint,
      linter(source) {
        lintSource = source;
        return [];
      },
    },
    "@uiw/react-codemirror": { __esModule: true, default: "CodeMirror" },
  });
  const editor = component(app, "CodeMirror").props;
  assert.equal(editor.placeholder, "Drop a JSON file or paste your menu JSON here");
  assert.equal(editor.indentWithTab, false);
  assert.equal(editor.autoFocus, true);
  assert.equal(button(app, "Paste"), undefined);
  assert.equal(lintSource({ state: EditorState.create({ doc: " " }) }).length, 0);
  const state = EditorState.create({ doc: editor.value });
  editor.onUpdate({ state: state.update(lint.setDiagnostics(state, lintSource({ state }))).state });
  assert.match(content(component(app, "TooltipContent")), /Line 1\./);
  assert.equal(component(app, "Tooltip").props.open, true);

  const view = {
    state,
    dispatch(change) {
      view.state = view.state.update(change).state;
    },
    focus() {},
  };
  editor.ref.current = { view };
  const target = nodes(app.render(), (node) => node.props?.onDropCapture)[0].props;
  const event = {
    prevented: false,
    preventDefault() {
      event.prevented = true;
    },
    stopPropagation() {},
  };
  target.onPasteCapture({ ...event, clipboardData: { files: [] } });
  assert.equal(event.prevented, false);

  const dropped = '{"items":[{"name":"Tea"}]}';
  target.onDropCapture({ ...event, dataTransfer: { files: [new File([dropped], "tea.json")] } });
  await new Promise(setImmediate);
  assert.equal(event.prevented, true);
  assert.equal(view.state.doc.toString(), dropped);

  const pasted = '{"items":[{"name":"Coffee"}]}';
  target.onPasteCapture({
    ...event,
    clipboardData: { files: [new File([pasted], "coffee.json")] },
  });
  await new Promise(setImmediate);
  assert.equal(view.state.doc.toString(), pasted);

  target.onDropCapture({ ...event, dataTransfer: { files: [new File(["image"], "menu.png")] } });
  assert.match(content(component(app, "TooltipContent")), /one JSON file at a time/);
  assert.equal(view.state.doc.toString(), pasted);

  props.importErrors = ["Item 1. Enter an item name.", "Item 2. Enter a price."];
  const tooltip = component(app, "TooltipContent");
  const list = nodes(tooltip, (node) => node.type === "ul")[0];
  assert.ok(list.props.children.some((item) => content(item) === props.importErrors[0]));
  assert.ok(list.props.children.some((item) => content(item) === props.importErrors[1]));
  list.props.ref.current = { scrollHeight: 500, clientHeight: 150, scrollTop: 0 };
  component(app, "TooltipTrigger").props.onKeyDown({ key: "PageDown", preventDefault() {} });
  assert.equal(list.props.ref.current.scrollTop, 150);
});

test("Quick add keeps invalid JSON open for correction and adds valid items to the menu list", () => {
  const props = {
    value: setup.freshManualSetup(),
    currency: "GBP",
    errors: {},
    update(change) {
      props.value = change(props.value);
    },
  };
  const inventory = mount("manual-setup-inventory", "ManualMenuSetup", props);
  const quickAdd = component(inventory, "MenuQuickAdd").props;
  const app = mount("menu-quick-add", "MenuQuickAdd", quickAdd, {
    "next/dynamic": { __esModule: true, default: () => "MenuJsonEditor" },
    "@/lib/menu-json-format": { formatMenuJson },
  });
  const dialog = () => component(app, "Dialog");
  const input = () => component(app, "MenuJsonEditor").props;
  dialog().props.onOpenChange(true);
  assert.equal(component(app, "DialogContent").props.variant, "fullscreen");
  assert.equal(content(component(app, "DialogTopBar")), "Quick add menu items");
  assert.equal(button(app, "Add items").props.disabled, true);
  assert.equal(button(app, "Add items").props.form, component(app, "form").props.id);
  input().onChange('{"items":[}');
  submit(app);
  assert.equal(dialog().props.open, true);
  assert.equal(input().value, '{"items":[}');
  assert.match(input().importErrors[0], /Enter valid JSON/);
  assert.equal(props.value.menu.length, 0);

  input().onChange(
    '{"items":[{"name":"Missing price","category":"Drinks"},{"name":"Missing category","price":2}]}',
  );
  submit(app);
  assert.equal(dialog().props.open, true);
  assert.match(input().value, /\n {4}\{\n {6}"name": "Missing price"/);
  assert.match(input().importErrors[0], /Item 1 .*Enter a price/);
  assert.match(input().importErrors[1], /Item 2 .*Enter a category/);
  assert.equal(props.value.menu.length, 0);

  const example = JSON.stringify(manualFixtures.quickAddMenuExample);
  input().onChange(example);
  assert.equal(input().importErrors.length, 0);
  submit(app);
  assert.equal(dialog().props.open, false);
  dialog().props.onOpenChange(true);
  assert.equal(input().value, "");
  assert.equal(props.value.menu.length, 2);
  assert.ok(
    component(inventory, "ManualMenuList").props.value.menu.some(
      ({ name }) => name === "Falafel wrap",
    ),
  );
});

test("menu editor selects the tab containing the first invalid field", () => {
  const props = {
    open: true,
    draft: structuredClone(emptyBusinessMenuDraft),
    currency: "GBP",
    errors: {},
    categories: [],
    onSave(draft) {
      props.errors = businessSetup.validateBusinessMenu(draft, props.currency);
    },
  };
  const app = mount("business-menu-editor", "BusinessMenuEditor", props);
  const tabs = () => component(app, "Tabs");
  assert.equal(tabs().props.value, "base");
  props.draft.name = "Iced tea";
  props.draft.price = "4.50";
  tabs().props.onValueChange("advanced", { cancel: assert.fail });
  props.draft.name = "";
  submit(app);
  assert.equal(tabs().props.value, "base");
  assert.ok(props.errors.name);

  props.draft.name = "Iced tea";
  props.draft.price = "4.50";
  props.draft.details.optionGroups.push({
    id: "size",
    name: "Size",
    required: false,
    multiple: false,
    choices: [],
  });
  submit(app);
  assert.equal(tabs().props.value, "advanced");
  assert.ok(props.errors["group-0-name"]);
});

test("the menu editor lets owners switch tabs with unfinished details or choices", () => {
  const props = {
    open: true,
    draft: structuredClone(emptyBusinessMenuDraft),
    currency: "GBP",
    errors: {},
    categories: [],
  };
  const app = mount("business-menu-editor", "BusinessMenuEditor", props);
  const tabs = () => component(app, "Tabs");
  const changeTab = (value) => tabs().props.onValueChange(value, { cancel: assert.fail });
  changeTab("advanced");
  assert.equal(tabs().props.value, "advanced");
  props.draft.details.optionGroups.push({
    id: "size",
    name: "Size",
    required: false,
    multiple: false,
    choices: [],
  });
  changeTab("base");
  assert.equal(tabs().props.value, "base");
  assert.equal(component(app, "BusinessMenuChoiceCanvas").props.groups[0].id, "size");
});

test("unfinished canvas links prevent saving through the item details tab", () => {
  let saves = 0;
  const props = {
    open: true,
    draft: { ...structuredClone(emptyBusinessMenuDraft), name: "Pizza", price: "155" },
    currency: "INR",
    errors: {},
    categories: [],
    onChange(draft) {
      props.draft = draft;
    },
    onSave() {
      saves++;
    },
  };
  const app = mount("business-menu-editor", "BusinessMenuEditor", props);
  const switchTo = (value) =>
    component(app, "Tabs").props.onValueChange(value, { cancel: assert.fail });
  switchTo("advanced");
  component(app, "BusinessMenuChoiceCanvas").props.onChange(
    props.draft.details.optionGroups,
    { conditions: [{ id: "empty", when: { match: "all", conditions: [] } }], actions: [] },
    "Add a choice to this condition.",
  );
  switchTo("base");
  submit(app);
  assert.equal(saves, 0);
  assert.equal(component(app, "Tabs").props.value, "advanced");
  assert.equal(component(app, "BusinessMenuChoiceCanvas").props.reviewRequest, 1);
  assert.equal(app.snackbars.at(-1), "Add a choice to this condition.");
});

test("availability switches describe the resulting draft setting in a snackbar", () => {
  const props = {
    open: true,
    draft: structuredClone(emptyBusinessMenuDraft),
    currency: "GBP",
    errors: {},
    categories: [],
    onChange(draft) {
      props.draft = draft;
    },
  };
  const app = mount("business-menu-editor", "BusinessMenuEditor", props);
  for (const [setting, offMessage, onMessage] of [
    ["visible", /hidden from guests/, /appear on the menu/],
    ["available", /sold out/, /available to order/],
    ["allowInstructions", /notes are disabled/, /notes are enabled/],
  ]) {
    const getSwitch = () =>
      nodes(
        app.render(),
        (node) => node.type === "Switch" && node.props.id === `setup-${setting}`,
      )[0];
    assert.equal(getSwitch().props["aria-describedby"], undefined);
    getSwitch().props.onCheckedChange(false);
    assert.equal(props.draft.details[setting], false);
    assert.match(app.snackbars.at(-1), offMessage);
    getSwitch().props.onCheckedChange(true);
    assert.equal(props.draft.details[setting], true);
    assert.match(app.snackbars.at(-1), onMessage);
  }
  assert.equal(app.snackbars.length, 6);
});

test("the first menu photo becomes the cover when the photo list changes", () => {
  const draft = structuredClone(emptyBusinessMenuDraft);
  const first = "/images/menu/first.webp";
  const second = "/images/menu/second.webp";
  draft.details.image = first;
  draft.details.galleryImages = [second];
  const props = {
    open: true,
    draft,
    currency: "GBP",
    errors: {},
    categories: [],
    onChange(next) {
      props.draft = next;
    },
    onSave(next) {
      props.draft = next;
    },
  };
  const app = mount("business-menu-editor", "BusinessMenuEditor", props);
  const photos = () => component(app, "BusinessMenuPhotos").props;
  assert.deepEqual(Array.from(photos().photos), [first, second]);

  photos().onChange([second, first]);
  assert.equal(props.draft.details.image, second);
  assert.deepEqual(Array.from(props.draft.details.galleryImages), [first]);

  photos().onChange([first]);
  assert.equal(props.draft.details.image, first);
  assert.equal(props.draft.details.galleryImages.length, 0);

  props.draft.details.image = "";
  props.draft.details.galleryImages = [second];
  submit(app);
  assert.equal(props.draft.details.image, second);
  assert.equal(props.draft.details.galleryImages.length, 0);
});

test("branding suggests distinct colors from both logos and preserves the selected shade", () => {
  const props = {
    value: {
      ...reviewedBranding,
      fullLogo: { ...testLogo, colors: ["#00796B", "#CC4510", "#222222"] },
      iconLogo: { ...testLogo, colors: ["#00796B", "#D04914", "#E0A020"] },
      color: "#D04914",
    },
    restaurantName: "Market Café",
    busy: false,
  };
  const app = mount("restaurant-branding-fields", "RestaurantBrandingFields", props);
  const swatches = () => nodes(app.render(), (node) => node.type === "FilterChip");
  const suggestions = () =>
    nodes(
      nodes(app.render(), (node) => node.props?.["aria-live"] === "polite")[0],
      (node) => node.type === "FilterChip",
    );
  assert.deepEqual(suggestions().map(content), ["Teal", "#D04914", "#222222", "#E0A020"]);
  assert.equal(swatches().filter((chip) => content(chip) === "Teal").length, 1);
  assert.equal(suggestions().find((chip) => content(chip) === "#D04914").props.pressed, true);

  props.value.iconLogo = null;
  assert.deepEqual(suggestions().map(content), ["Teal", "#CC4510", "#222222"]);
  assert.equal(
    swatches().find((chip) => content(chip) === "Current color (#D04914)").props.pressed,
    true,
  );
});

test("registration, restaurant details, branding and setup connect to the owner panel", (t) => {
  reset(null);
  const registration = mount("owner-signup-form", "OwnerSignupForm");
  fill(registration, "Input", "signup-name", "Alex Morgan");
  fill(registration, "Input", "signup-email", "alex@example.com");
  fill(registration, "PasswordInput", "signup-password", "RiverTable2026!");
  fill(registration, "PasswordInput", "signup-confirmation", "RiverTable2026!");
  submit(registration);
  assert.equal(registration.routes.at(-1), "/admin");

  const restaurant = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "restaurant",
  });
  component(restaurant, "SignupLocationFields").props.onChange({ country: "GB", currency: "GBP" });
  fill(restaurant, "OwnerField", "details-name", "Market Café");
  component(restaurant, "OnboardingAddress").props.onChange("7 Market Street");
  nodes(
    restaurant.render(),
    (node) => node.type?.name === "BusinessTypeCombobox",
  )[0].props.onChange("cafe");
  submit(restaurant);
  assert.equal(restaurant.routes.at(-1), "/onboarding?step=contact");

  let contact = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "contact",
  });
  assert.equal(component(contact, "OwnerField").props.id, "details-email");
  component(contact, "RestaurantPhoneField").props.onChange("2079460958");
  button(contact, "Previous").props.onClick();
  assert.equal(contact.routes.at(-1), "/onboarding?step=restaurant");
  contact = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "contact",
  });
  assert.equal(
    nodes(
      contact.render(),
      (node) => node.type === "RestaurantPhoneField" && node.props.id === "details-phone",
    )[0].props.value,
    "2079460958",
  );
  submit(contact);
  assert.equal(contact.routes.at(-1), "/onboarding?step=branding");

  const branding = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "branding",
  });
  const fields = component(branding, "RestaurantBrandingFields");
  assert.equal(button(branding, "Next").props.disabled, true);
  assert.equal(button(branding, "Save & exit"), undefined);
  fields.props.onChange({ ...fields.props.value, iconLogo: testLogo, color: "#00796B" });
  assert.equal(button(branding, "Next").props.disabled, true);
  assert.deepEqual(branding.appliedColors, ["#00796B"]);
  submit(branding);
  assert.deepEqual(branding.routes, []);
  assert.equal(
    setup.manualOnboardingDestination(setup.freshManualSetup(), setup.readBusinessDetailsDraft()),
    "/onboarding?step=branding",
  );
  const deepLink = manual("menu");
  deepLink.render();
  assert.equal(deepLink.routes.at(-1), "/onboarding?step=branding");
  const partial = component(branding, "RestaurantBrandingFields");
  partial.props.onChange({ ...partial.props.value, fullLogo: testLogo });
  assert.equal(button(branding, "Next").props.disabled, false);
  submit(branding);
  assert.equal(branding.routes.at(-1), "/onboarding?step=menu");
  assert.equal(setup.readBusinessDetailsDraft().branding.color, "#00796B");
  assert.equal(setup.readBusinessDetailsDraft().branding.reviewed, true);
  assert.deepEqual(branding.appliedColors, ["#00796B"]);
  const restoredBranding = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "branding",
  });
  restoredBranding.render();
  assert.deepEqual(restoredBranding.appliedColors, ["#00796B"]);

  const menu = manual("menu");
  for (const [index, name] of ["Tea", "Coffee", "Lemonade"].entries()) {
    assert.equal(button(menu, "Next").props.disabled, true);
    button(menu, "Next").props.onClick();
    assert.equal(menu.routes.length, 0);
    component(menu, "ManualMenuSetup").props.update(
      (value) =>
        setup.saveSetupMenuItem(
          value,
          { ...emptyBusinessMenuDraft, name, category: "Drinks", price: "3.50" },
          "GBP",
          crypto.randomUUID(),
        ).value,
    );
    assert.equal(button(menu, "Next").props.disabled, index < 2);
  }
  button(menu, "Next").props.onClick();
  assert.equal(menu.routes.at(-1), "/onboarding?step=tables");

  const tables = manual("tables");
  component(tables, "ManualTablesSetup").props.update((value) => ({
    ...value,
    tableService: false,
  }));
  button(tables, "Next").props.onClick();
  assert.equal(tables.routes.at(-1), "/onboarding?step=services");

  const services = manual("services");
  assert.ok(component(services, "ManualGuestServices"));
  button(services, "Next").props.onClick();
  assert.equal(services.routes.at(-1), "/onboarding?step=service");

  const service = manual("service");
  assert.equal(
    component(service, "ManualServiceSettings").props.value.service.timezone,
    "Europe/London",
  );
  button(service, "Next").props.onClick();
  assert.equal(service.routes.at(-1), "/onboarding?step=billing");

  const billing = manual("billing");
  component(billing, "ManualBillingSettings").props.update((value) => ({
    ...value,
    billing: { ...value.billing, counter: false, online: true, taxMode: "none" },
  }));
  button(billing, "Next").props.onClick();
  assert.equal(billing.routes.at(-1), "/onboarding?step=team");
  const team = manual("team");
  assert.equal(button(team, "Finish setup").props.disabled, false);
  const failSave = t.mock.method(sessionStorage, "setItem", () => {
    throw new Error("Storage full");
  });
  button(team, "Finish setup").props.onClick();
  assert.deepEqual(team.routes, []);
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
  failSave.mock.restore();
  button(team, "Finish setup").props.onClick();
  assert.equal(team.routes.at(-1), "/admin");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, true);
});

test("Save & exit never marks setup complete", () => {
  reset();
  const menu = manual("menu");
  button(menu, "Save & exit").props.onClick();
  assert.equal(menu.routes.at(-1), "/");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
  const review = manual("review");
  assert.ok(component(review, "ManualMenuSetup"));
  assert.equal(review.routes.at(-1), "/onboarding?step=menu");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
});

test("Save & exit keeps the draft open when browser storage is full and can be retried", (t) => {
  reset();
  const app = manual("menu");
  const failSave = t.mock.method(sessionStorage, "setItem", () => {
    throw new Error("Storage full");
  });
  component(app, "ManualMenuSetup").props.update((value) => ({
    ...value,
    menuDraft: { ...value.menuDraft, name: "Unfinished tea" },
  }));
  button(app, "Save & exit").props.onClick();
  assert.deepEqual(app.routes, []);
  assert.equal(setup.readManualSetupDraft().value.menuDraft.name, "Unfinished tea");
  assert.equal(JSON.parse(savedDrafts.get(setup.manualDraftKey)).menuDraft.name, "");

  failSave.mock.restore();
  button(app, "Save & exit").props.onClick();
  assert.equal(app.routes.at(-1), "/");
  assert.equal(JSON.parse(savedDrafts.get(setup.manualDraftKey)).menuDraft.name, "Unfinished tea");
});

test("all nine steps share progress, a step sheet and inline navigation", () => {
  reset();
  setup.writeBusinessDetailsDraft({
    ...emptyOnboardingBusinessDetails,
    country: "GB",
    currency: "GBP",
    name: "Market Café",
    businessType: "cafe",
    address: "7 Market Street",
    phone: "2079460958",
    branding: { ...reviewedBranding, reviewed: false },
  });
  const imported = setup.importSetupMenu(
    setup.freshManualSetup(),
    JSON.stringify({
      items: ["Tea", "Coffee", "Lemonade"].map((name) => ({ name, category: "Drinks", price: 3 })),
    }),
    "GBP",
  );
  assert.equal(imported.ok, true);
  setup.writeManualSetupDraft({
    ...imported.value,
    tables: ["1", "2"].map((number) => ({ id: crypto.randomUUID(), number, seats: "2" })),
  });
  assert.deepEqual(
    manualFixtures.ownerOnboardingSteps.map((entry) => entry.id),
    [
      "restaurant",
      "contact",
      "branding",
      "menu",
      "tables",
      "services",
      "service",
      "billing",
      "team",
    ],
  );
  manualFixtures.ownerOnboardingSteps.forEach((entry, index) => {
    const app =
      index < 3
        ? mount("business-details-onboarding", "BusinessDetailsOnboarding", {
            initialStep: entry.id,
          })
        : manual(entry.id);
    const tree = app.render();
    const progress = nodes(tree, (node) => node.type === "Progress")[0];
    assert.equal(progress.props.value, 4);
    assert.equal(progress.props.max, 9);
    const steps = nodes(tree, (node) => node.type === "SidebarMenuButton");
    assert.equal(steps.length, 9);
    assert.equal(steps.filter((node) => node.props["aria-current"] === "step").length, 1);
    assert.equal(steps[index].props.isActive, true);
    assert.ok(component(app, "Sheet"), "steps remain accessible on mobile");
    const main = nodes(
      tree,
      (node) => node.type === "PageContainer" && node.props.as === "main",
    )[0];
    assert.equal(main.props.size, "md");
    const footer = component(app, "footer");
    assert.ok(
      nodes(
        footer,
        (node) =>
          node.type === "Button" &&
          content(node) === (entry.id === "team" ? "Finish setup" : "Next"),
      ).length,
    );
    assert.equal(!!button(app, "Save & exit"), entry.id !== "branding");
    assert.equal(nodes(tree, (node) => node.type === "Select").length, 0);
    assert.doesNotMatch(content(tree), /Next: Menu|Setup overview|Finish later/);
    if (entry.id !== "team") assert.ok(button(app, "Next"));
    if (index > 0) assert.ok(button(app, "Previous"));
    if (index < 3) {
      const form = component(app, "form");
      assert.equal(button(app, "Next").props.form, form.props.id);
      assert.equal(button(app, "Next").props.type, "submit");
    }
  });
});

test("restaurant edits survive remounting before Next and sidebar navigation retains unfinished menu work", () => {
  reset();
  const restaurant = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "restaurant",
  });
  fill(restaurant, "OwnerField", "details-name", "My café draft");
  const restored = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "restaurant",
  });
  assert.equal(component(restored, "OwnerField").props.value, "My café draft");

  const menu = manual("menu");
  component(menu, "ManualMenuSetup").props.update((value) => ({
    ...value,
    menuDraft: { ...value.menuDraft, name: "Unfinished tea" },
  }));
  const steps = nodes(menu.render(), (node) => node.type === "SidebarMenuButton");
  assert.equal(steps[4].props.disabled, true, "upcoming steps use Next to validate progress");
  steps[1].props.onClick();
  assert.equal(menu.routes.at(-1), "/onboarding?step=contact");
  assert.equal(setup.readManualSetupDraft().value.menuDraft.name, "Unfinished tea");
});
