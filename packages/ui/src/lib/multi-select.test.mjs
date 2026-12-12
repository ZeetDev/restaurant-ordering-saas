import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { multiSelectOptions, renameTag, reorderTags, tagKey, uniqueTags } from "./multi-select.ts";
// Match the existing M3E tests: resolve Google's extensionless internal JS as the bundler does.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier.startsWith(".") &&
      context.parentURL?.includes("/@material/material-color-utilities/")
    ) {
      const candidate = new URL(`${specifier}.js`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { tagColorTones } = await import("./multi-select-colors.ts");

const require = createRequire(import.meta.url);
const helpers = { multiSelectOptions, tagKey, uniqueTags, renameTag, reorderTags };
const find = (node, name) => {
  if (Array.isArray(node)) return node.flatMap((child) => find(child, name));
  if (!node || typeof node !== "object") return [];
  return [...(node.type === name ? [node] : []), ...find(node.props?.children, name)];
};
function mount(overrides = {}) {
  const props = { label: "Tags", options: ["Veg", "Spicy"], value: [], ...overrides };
  const slots = [];
  let cursor = 0;
  const feedback = [];
  props.onValueChange ??= (next) => {
    props.value = next;
  };
  const exports = {};
  runInNewContext(
    ts.transpileModule(
      readFileSync(new URL("../components/m3e/multi-select.tsx", import.meta.url), "utf8"),
      {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
      },
    ).outputText,
    {
      exports,
      requestAnimationFrame() {},
      HTMLInputElement: class HTMLInputElement {
        static [Symbol.hasInstance](instance) {
          return instance?.tagName === "INPUT";
        }
      },
      require(name) {
        if (name === "react/jsx-runtime") return require(name);
        if (name === "react")
          return {
            useId: () => "tags-id",
            useState(initial) {
              const i = cursor++;
              if (!(i in slots)) slots[i] = initial;
              return [
                slots[i],
                (next) => {
                  slots[i] = typeof next === "function" ? next(slots[i]) : next;
                },
              ];
            },
          };
        if (name === "../../lib/multi-select") return helpers;
        if (name === "@dnd-kit/react/sortable")
          return {
            isSortable: (source) =>
              source && typeof source.initialIndex === "number" && typeof source.index === "number",
          };
        if (name === "./multi-select-option")
          return { MultiSelectOptionRow: "MultiSelectOptionRow", tagColorProps: () => ({}) };
        if (name.endsWith("haptics"))
          return { useHaptics: () => ({ feedback: (kind) => feedback.push(kind) }) };
        if (name === "./combobox")
          return new Proxy(
            {},
            {
              get: (_, key) =>
                key === "useComboboxAnchor" ? () => ({ current: null }) : String(key),
            },
          );
        return new Proxy({}, { get: (_, key) => String(key) });
      },
    },
  );
  const render = () => {
    cursor = 0;
    return exports.MultiSelect(props);
  };
  return { props, feedback, render, root: () => find(render(), "Combobox")[0] };
}

test("matching trims and deduplicates case without creating duplicate tags", () => {
  assert.deepEqual(uniqueTags([" Veg ", "veg", "", "Spicy"]), ["Veg", "Spicy"]);
  assert.deepEqual(multiSelectOptions(["Veg", "Vegan"], " veg ", true, 30), [
    { label: "Veg" },
    { label: "Vegan" },
  ]);
  assert.deepEqual(multiSelectOptions([], "   ", true, 30), []);
  assert.deepEqual(multiSelectOptions([], "x".repeat(31), true, 30), []);
  assert.deepEqual(multiSelectOptions([], " New ", true, 30), [{ label: "New", create: true }]);
});

test("create, select, detach and reselect keep custom options and emit one creation", () => {
  const created = [];
  const app = mount({ onCreateOption: (tag) => created.push(tag) });
  app.root().props.onInputValueChange(" Seasonal ");
  const candidate = app.root().props.items.find((item) => item.create);
  app.root().props.onValueChange([candidate]);
  assert.deepEqual(created, ["Seasonal"]);
  assert.equal(app.props.value[0], "Seasonal");
  assert.equal(app.root().props.inputValue, "");
  app.root().props.onValueChange([]);
  const saved = app.root().props.items.find((item) => item.label === "Seasonal");
  assert.equal(saved.create, undefined);
  app.root().props.onValueChange([saved]);
  assert.equal(created.length, 1);
  assert.equal(app.feedback.length, 3);
});

test("controlled selection limits allow removal and disabled/read-only states reject mutation", () => {
  const app = mount({ value: ["Veg"], maxSelected: 1 });
  app.root().props.onValueChange([{ label: "Veg" }, { label: "Spicy" }]);
  assert.equal(app.props.value.length, 1);
  app.root().props.onInputValueChange("New");
  assert.equal(
    app.root().props.items.some((item) => item.create),
    false,
  );
  app.root().props.onValueChange([]);
  assert.equal(app.props.value.length, 0);
  for (const state of ["disabled", "readOnly"]) {
    const locked = mount({ [state]: true });
    locked.root().props.onValueChange([{ label: "Veg" }]);
    assert.equal(locked.props.value.length, 0);
    assert.equal(locked.feedback.length, 0);
  }
});

test("labels, form names, errors and IME-safe form protection are exposed", () => {
  const app = mount({ id: "menu-tags", name: "tags", required: true, error: "Pick a tag" });
  assert.equal(find(app.render(), "FieldLabel")[0].props.htmlFor, "menu-tags");
  assert.equal(app.root().props.name, "tags");
  assert.equal(app.root().props.required, true);
  const chips = find(app.render(), "ComboboxValue")[0].props.children([]);
  const input = find(chips, "ComboboxChipsInput")[0];
  assert.equal(input.props["aria-invalid"], true);
  assert.equal(input.props["aria-describedby"], "menu-tags-description");
  let prevented = 0;
  const key = (isComposing) =>
    app.render().props.onKeyDown({
      key: "Enter",
      target: { tagName: "INPUT" },
      nativeEvent: { isComposing },
      preventDefault() {
        prevented++;
      },
    });
  key(true);
  assert.equal(prevented, 0);
  key(false);
  assert.equal(prevented, 1);
});

const row = (app, label) => {
  const item = app.root().props.items.find((entry) => entry.label === label);
  return find(app.render(), "ComboboxList")[0].props.children(item).props;
};

test("renaming updates catalogue, selection and color without losing the tag", () => {
  const app = mount({ value: ["Veg"] });
  row(app, "Veg").onColor("green");
  assert.equal(row(app, "Veg").color, "green");
  assert.match(row(app, "Veg").onRename("Spicy"), /already exists/);
  assert.match(row(app, "Veg").onRename(" "), /1–30/);
  assert.equal(row(app, "Veg").onRename("Vegetarian"), undefined);
  assert.equal(app.props.value[0], "Vegetarian");
  assert.equal(row(app, "Vegetarian").color, "green");
  assert.equal(
    app.root().props.items.some((item) => item.label === "Veg"),
    false,
  );
});

test("deleting a created selected tag removes the option, chip and color; recreating works", () => {
  const app = mount();
  app.root().props.onInputValueChange("New");
  app.root().props.onValueChange([app.root().props.items.find((item) => item.create)]);
  row(app, "New").onColor("red");
  row(app, "New").onDelete();
  assert.equal(app.props.value.length, 0);
  assert.equal(
    app.root().props.items.some((item) => item.label === "New"),
    false,
  );
  app.root().props.onInputValueChange("New");
  const candidate = app.root().props.items.find((item) => item.create);
  app.root().props.onValueChange([candidate]);
  assert.equal(row(app, "New").color, "default");
});

test("dnd drop reorders options only; cancellation, outside drops and filtered lists do not", () => {
  const app = mount({ value: ["Veg"] });
  const end = (event) => find(app.render(), "DragDropProvider")[0].props.onDragEnd(event);
  const event = {
    canceled: false,
    operation: { source: { id: "Veg", initialIndex: 0, index: 1 }, target: {} },
  };
  end({ ...event, canceled: true });
  assert.equal(app.root().props.items[0].label, "Veg");
  end({ ...event, operation: { ...event.operation, target: null } });
  assert.equal(app.root().props.items[0].label, "Veg");
  app.root().props.onInputValueChange("V");
  assert.equal(row(app, "Veg").sortingDisabled, true);
  end(event);
  app.root().props.onInputValueChange("");
  assert.equal(app.root().props.items[0].label, "Veg");
  end(event);
  assert.equal(app.root().props.items[0].label, "Spicy");
  assert.equal(app.props.value[0], "Veg");
  assert.equal(app.props.value.length, 1);
});

test("option callbacks persist management changes and locked controls reject them", () => {
  const app = mount();
  app.props.onOptionsChange = (labels) => {
    app.props.options = labels;
  };
  app.props.onColorsChange = (colors) => {
    app.props.colors = colors;
  };
  row(app, "Veg").onColor("blue");
  row(app, "Veg").onRename("Vegan");
  assert.equal(app.props.options[0], "Vegan");
  assert.equal(app.props.colors.vegan, "blue");
  row(app, "Vegan").onDelete();
  assert.equal(app.props.options.includes("Vegan"), false);
  for (const state of ["disabled", "readOnly"]) {
    const locked = mount({ [state]: true, value: ["Veg"] });
    assert.equal(row(locked, "Veg").locked, true);
    row(locked, "Veg").onDelete();
    row(locked, "Veg").onRename("Other");
    row(locked, "Veg").onColor("blue");
    assert.equal(locked.props.value[0], "Veg");
    assert.equal(row(locked, "Veg").color, "default");
  }
});

test("all tag color pairs have readable contrast in light and dark themes", () => {
  const luminance = (hex) => {
    const channels = hex
      .slice(1)
      .match(/../g)
      .map((channel) => parseInt(channel, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  for (const pair of Object.values(tagColorTones))
    for (const [bg, fg] of [
      [pair.light, pair.onLight],
      [pair.dark, pair.onDark],
    ]) {
      const a = luminance(bg),
        b = luminance(fg);
      assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5);
    }
});
