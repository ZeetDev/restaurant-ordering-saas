import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import * as countryFlags from "country-flag-icons/react/3x2";
import ts from "typescript";

import { businessCountries, businessCurrencies } from "../data/static/business-locales.ts";
import { countryCurrencies } from "../data/static/country-currencies.ts";
const require = createRequire(import.meta.url);
function render(props = {}, editing = false) {
  const changes = [];
  const feedback = [];
  const exports = {};
  const source = ts.transpileModule(
    readFileSync(
      new URL("../components/owner/signup-location-fields.tsx", import.meta.url),
      "utf8",
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
  ).outputText;
  runInNewContext(source, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react") return { useState: () => [editing, () => {}] };
      if (name.endsWith("/haptics"))
        return { useHaptics: () => ({ feedback: (kind) => feedback.push(kind) }) };
      if (name.endsWith("/business-locales")) return { businessCountries, businessCurrencies };
      if (name.endsWith("/country-currencies")) return { countryCurrencies };
      if (name === "country-flag-icons/react/3x2") return countryFlags;
      if (name.endsWith("/auth-field"))
        return { AuthField: "AuthField", fieldDescription: () => undefined };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  const tree = exports.SignupLocationFields({
    country: "",
    currency: "",
    onChange: (locale) => changes.push({ ...locale }),
    ...props,
  });
  return { tree, changes, feedback };
}
function nodes(tree, predicate) {
  if (Array.isArray(tree)) return tree.flatMap((node) => nodes(node, predicate));
  if (!tree || typeof tree !== "object") return [];
  return [...(predicate(tree) ? [tree] : []), ...nodes(tree.props?.children, predicate)];
}
function select(tree, name) {
  return nodes(tree, (node) => node.type === "Combobox" && node.props.name === name)[0];
}

test("country selection updates country and suggested currency together, with selection feedback", () => {
  const app = render();
  select(app.tree, "country").props.onValueChange("IN");
  assert.deepEqual(app.changes, [{ country: "IN", currency: "INR" }]);
  assert.deepEqual(app.feedback, ["selection"]);
  assert.equal(select(app.tree, "currency"), undefined);
});
test("country defaults cover supported territories and only use supported menu currencies", () => {
  const currencies = new Set(businessCurrencies.map((item) => item.value));
  for (const country of businessCountries) {
    if (country.value === "AQ") continue;
    assert.ok(currencies.has(countryCurrencies[country.value]), country.value);
  }
  assert.equal(countryCurrencies.US, "USD");
  assert.equal(countryCurrencies.GB, "GBP");
  assert.equal(countryCurrencies.JP, "JPY");
  assert.equal(countryCurrencies.DE, "EUR");
});

test("every country has a bundled flag", () => {
  for (const { value } of businessCountries)
    assert.equal(typeof countryFlags[value], "function", value);
});

test("comboboxes expose searchable labels and filtered list renderers while retaining ISO values", () => {
  const app = render({ country: "IN", currency: "INR" }, true);
  assert.equal(select(app.tree, "country").props.itemToStringLabel("IN"), "India");
  assert.equal(select(app.tree, "currency").props.itemToStringLabel("USD"), "US Dollar");
  for (const list of nodes(app.tree, (node) => node.type === "ComboboxList")) {
    assert.equal(typeof list.props.children, "function");
  }
  select(app.tree, "country").props.onValueChange(null);
  assert.deepEqual(app.changes, [{ country: "", currency: "" }]);
});
test("saved currency overrides survive rendering and currency edits keep the country", () => {
  const saved = render({ country: "IN", currency: "USD" });
  assert.deepEqual(saved.changes, []);
  assert.equal(
    nodes(saved.tree, (node) => node.type === "input" && node.props.name === "currency")[0].props
      .value,
    "USD",
  );
  const editing = render({ country: "IN", currency: "INR" }, true);
  select(editing.tree, "currency").props.onValueChange("USD");
  assert.deepEqual(editing.changes, [{ country: "IN", currency: "USD" }]);
});
test("changing country preserves a currency locked by existing menu prices", () => {
  const app = render({ country: "IN", currency: "INR", currencyLocked: true }, true);
  select(app.tree, "country").props.onValueChange("US");
  assert.deepEqual(app.changes, [{ country: "US", currency: "INR" }]);
  assert.equal(select(app.tree, "currency"), undefined);
  assert.equal(nodes(app.tree, (node) => node.type === "Button").length, 0);
});
test("missing defaults and currency errors expose a real selectable currency field", () => {
  for (const props of [
    { country: "AQ", currency: "" },
    { country: "IN", currency: "", errors: { currency: "Choose currency" } },
  ]) {
    const app = render(props);
    assert.ok(select(app.tree, "currency"));
    assert.equal(
      nodes(
        app.tree,
        (node) => node.type === "ComboboxInput" && node.props.id === "signup-currency",
      ).length,
      1,
    );
  }
  const app = render({ country: "IN", currency: "INR" });
  select(app.tree, "country").props.onValueChange("AQ");
  assert.deepEqual(app.changes, [{ country: "AQ", currency: "" }]);
});
