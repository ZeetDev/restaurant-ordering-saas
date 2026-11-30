import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import { NodeChangeset } from "@xyflow/react";
import ts from "typescript";

import * as locales from "../data/static/business-locales.ts";
import * as businessFixtures from "../data/static/business-setup.ts";
import * as manualFixtures from "../data/static/manual-setup.ts";
import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";
import {
  businessTypeIcons,
  emptyOnboardingBusinessDetails,
} from "../data/static/onboarding-business-details.ts";

import { validateLiveCredentials } from "./auth/validation.ts";
import * as businessCanvas from "./business-choice-canvas.ts";
import * as businessMenuOptions from "./business-menu-options.ts";
import * as businessMoney from "./business-money.ts";
import * as businessSetup from "./business-setup.ts";
import * as setup from "./manual-setup-preview.ts";
import * as detailsValidation from "./onboarding-business-details.ts";
const require = createRequire(import.meta.url);
const { emptyBusinessMenuDraft } = businessFixtures;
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
function mount(file, name, props = {}, modules = {}) {
  const slots = [],
    effects = [],
    routes = [],
    snackbars = [];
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
          useMemo: (calculate) => calculate(),
          useEffect(fn) {
            effects.push(fn);
          },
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
      if (specifier === "@workspace/ui/components/m3e/sonner") {
        const notify = (message) => snackbars.push(message);
        return { toast: { info: notify, success: notify, error: notify } };
      }
      if (specifier === "@/lib/manual-setup-preview") return setup;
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
function reset() {
  setup.writeBusinessDetailsDraft(structuredClone(emptyOnboardingBusinessDetails));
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
  assert.match(content(app.render()), /Iced tea/);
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

test("registration, both detail forms and every setup step connect to the owner panel", () => {
  reset();
  const registration = mount("owner-signup-form", "OwnerSignupForm");
  fill(registration, "Input", "signup-name", "Alex Morgan");
  fill(registration, "Input", "signup-email", "alex@example.com");
  fill(registration, "PasswordInput", "signup-password", "RiverTable2026!");
  fill(registration, "PasswordInput", "signup-confirmation", "RiverTable2026!");
  submit(registration);
  assert.equal(registration.routes.at(-1), "/onboarding?step=restaurant");

  const restaurant = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "restaurant",
  });
  component(restaurant, "SignupLocationFields").props.onChange({ country: "GB", currency: "GBP" });
  fill(restaurant, "OwnerField", "details-name", "Market Café");
  fill(restaurant, "OwnerField", "details-address", "7 Market Street");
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
  fill(contact, "OwnerField", "details-phone", "+44 2079460958");
  button(contact, "Previous").props.onClick();
  assert.equal(contact.routes.at(-1), "/onboarding?step=restaurant");
  contact = mount("business-details-onboarding", "BusinessDetailsOnboarding", {
    initialStep: "contact",
  });
  assert.equal(
    nodes(
      contact.render(),
      (node) => node.type === "OwnerField" && node.props.id === "details-phone",
    )[0].props.value,
    "+44 2079460958",
  );
  submit(contact);
  assert.equal(contact.routes.at(-1), "/onboarding?step=menu");

  const menu = manual("menu");
  component(menu, "ManualMenuSetup").props.update(
    (value) =>
      setup.saveSetupMenuItem(
        value,
        { ...emptyBusinessMenuDraft, name: "Tea", category: "Drinks", price: "3.50" },
        "GBP",
        crypto.randomUUID(),
      ).value,
  );
  button(menu, "Next").props.onClick();
  assert.equal(menu.routes.at(-1), "/onboarding?step=tables");

  const tables = manual("tables");
  component(tables, "ManualTablesSetup").props.update((value) => ({
    ...value,
    tableService: false,
  }));
  button(tables, "Next").props.onClick();
  assert.equal(tables.routes.at(-1), "/onboarding?step=service");

  const service = manual("service");
  component(service, "ManualServiceSettings").props.update((value) => ({
    ...value,
    service: { ...value.service, timezone: "Europe/London" },
  }));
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
  button(team, "Next").props.onClick();
  assert.equal(team.routes.at(-1), "/onboarding?step=test");

  const beforeTest = manual("review");
  assert.equal(button(beforeTest, "Finish setup").props.disabled, true);
  const walkthrough = manual("test");
  nodes(walkthrough.render(), (node) => node.type?.name === "TestWalkthrough")[0].props.complete();
  button(walkthrough, "Next").props.onClick();
  assert.equal(walkthrough.routes.at(-1), "/onboarding?step=review");
  const review = manual("review");
  assert.equal(button(review, "Finish setup").props.disabled, false);
  button(review, "Finish setup").props.onClick();
  assert.equal(review.routes.at(-1), "/workspace?setup=manual");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, true);

  const panel = mount("manual-owner-workspace", "ManualOwnerWorkspace");
  assert.match(content(panel.render()), /Market Café/);
  assert.match(content(panel.render()), /Your restaurant panel/);
  assert.match(content(panel.render()), /No orders yet/);
  assert.deepEqual(panel.routes, []);
});

test("panel entry resumes incomplete onboarding and Save & exit never marks it complete", () => {
  reset();
  const panel = mount("manual-owner-workspace", "ManualOwnerWorkspace");
  panel.render();
  assert.equal(panel.routes.at(-1), "/onboarding?step=restaurant");
  const menu = manual("menu");
  button(menu, "Save & exit").props.onClick();
  assert.equal(menu.routes.at(-1), "/");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
  const review = manual("review");
  button(review, "Finish setup").props.onClick();
  assert.notEqual(review.routes.at(-1), "/workspace?setup=manual");
  assert.equal(setup.readManualSetupDraft().value.onboardingCompleted, false);
});

test("all nine steps share progress, a step sheet and inline navigation", () => {
  reset();
  assert.deepEqual(
    manualFixtures.ownerOnboardingSteps.map((entry) => entry.id),
    ["restaurant", "contact", "menu", "tables", "service", "billing", "team", "test", "review"],
  );
  manualFixtures.ownerOnboardingSteps.forEach((entry, index) => {
    const app =
      index < 2
        ? mount("business-details-onboarding", "BusinessDetailsOnboarding", {
            initialStep: entry.id,
          })
        : manual(entry.id);
    const tree = app.render();
    const progress = nodes(tree, (node) => node.type === "Progress")[0];
    assert.equal(progress.props.value, 0);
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
        (node) => node.type === "Button" && content(node) === (index < 8 ? "Next" : "Finish setup"),
      ).length,
    );
    assert.ok(
      nodes(
        component(app, "header"),
        (node) => node.type === "Button" && content(node) === "Save & exit",
      ).length,
    );
    assert.equal(nodes(tree, (node) => node.type === "Select").length, 0);
    assert.doesNotMatch(content(tree), /Next: Menu|Setup overview|Finish later/);
    assert.ok(button(app, "Save & exit"));
    if (index < 8) assert.ok(button(app, "Next"));
    if (index > 0) assert.ok(button(app, "Previous"));
    if (index < 2) {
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
  assert.equal(steps[3].props.disabled, true, "upcoming steps use Next to validate progress");
  steps[1].props.onClick();
  assert.equal(menu.routes.at(-1), "/onboarding?step=contact");
  assert.equal(setup.readManualSetupDraft().value.menuDraft.name, "Unfinished tea");
});
