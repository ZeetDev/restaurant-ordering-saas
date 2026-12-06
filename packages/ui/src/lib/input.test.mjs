import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { cn } from "./m3e/cn.ts";
import * as controlSizes from "./m3e/control-sizes.ts";
import { parsePriceInput } from "./price-input.ts";

const require = createRequire(new URL("../../package.json", import.meta.url));
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const source = readFileSync(new URL("../components/m3e/input.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const exports = {};
runInNewContext(compiled, {
  exports,
  require(specifier) {
    if (specifier === "../../lib/m3e/cn") return { cn };
    if (specifier === "../../lib/m3e/control-sizes") return controlSizes;
    if (specifier === "../../lib/price-input") return { parsePriceInput };
    if (specifier === "./icon") return { Icon: () => null };
    return require(specifier);
  },
});
const { Input } = exports;
const textareaExports = {};
runInNewContext(
  ts.transpileModule(
    readFileSync(new URL("../components/m3e/textarea.tsx", import.meta.url), "utf8"),
    {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    },
  ).outputText,
  {
    exports: textareaExports,
    require(specifier) {
      if (specifier === "../../lib/m3e/cn") return { cn };
      if (specifier === "../../lib/m3e/control-sizes") return controlSizes;
      if (specifier === "./input") return exports;
      if (specifier === "../../behavior/sliding-number")
        return { SlidingNumber: ({ value }) => createElement("span", null, value) };
      return require(specifier);
    },
  },
);
const { Textarea } = textareaExports;
const icon = createElement(
  "svg",
  { viewBox: "0 0 24 24" },
  createElement("path", { d: "M0 0h24v24H0z" }),
);

for (const variant of ["outlined", "filled"]) {
  for (const size of ["xs", "sm", "md", "lg", "default"]) {
    test(`${variant}/${size}: native geometry and padding work for no, left, right and both icons`, () => {
      for (const [left, right] of [
        [false, false],
        [true, false],
        [false, true],
        [true, true],
      ]) {
        const tree = Input({
          variant,
          size,
          leftIcon: left ? icon : undefined,
          rightIcon: right ? icon : undefined,
          "aria-label": "Email",
        });
        const html = renderToStaticMarkup(tree);
        assert.equal((html.match(/<input\b/g) ?? []).length, 1);
        assert.equal((html.match(/<svg\b/g) ?? []).length, Number(left) + Number(right));
        const inputClass = html.match(/<input[^>]*class="([^"]*)"/)[1];
        const scale = size === "xs" || size === "sm" ? "compact" : "standard";
        assert.ok(inputClass.split(" ").includes(`h-control-${size === "default" ? "md" : size}`));
        assert.match(
          inputClass,
          variant === "filled" ? /\brounded-t-control-field\b/ : /\brounded-control-field\b/,
        );
        if (left)
          assert.ok(inputClass.split(" ").includes(`pl-control-padding-with-icon-${scale}`));
        if (right)
          assert.ok(inputClass.split(" ").includes(`pr-control-padding-with-icon-${scale}`));
        assert.equal(html.includes('data-slot="input-with-icons"'), left || right);
        assert.doesNotMatch(html, /leftIcon=|rightIcon=|hasLeftIcon=|hasRightIcon=/i);
      }
    });
  }
}

test("icon slots preserve input refs, native form props and error/disabled semantics", () => {
  const ref = { current: null };
  const onChange = () => {};
  const tree = Input({
    leftIcon: icon,
    rightIcon: icon,
    ref,
    onChange,
    disabled: true,
    id: "email",
    name: "email",
    type: "email",
    defaultValue: "alex@example.com",
    "aria-invalid": true,
    "aria-describedby": "email-error",
  });
  const [input, left, right] = tree.type(tree.props).props.children;
  assert.equal(input.props.ref, ref);
  assert.equal(input.props.onChange, onChange);
  const html = renderToStaticMarkup(tree);
  assert.match(html, /id="email"/);
  assert.match(html, /name="email"/);
  assert.match(html, /type="email"/);
  assert.match(html, /disabled=""/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /aria-describedby="email-error"/);
  for (const slot of [left, right]) {
    assert.equal(slot.props["aria-hidden"], "true");
    assert.match(slot.props.className, /pointer-events-none/);
    assert.match(slot.props.className, /text-control-text-disabled/);
  }
});

test("plain and input-group consumers keep the same element and custom native attributes", () => {
  const tree = Input({
    leftIcon: null,
    rightIcon: false,
    "data-slot": "input-group-control",
    className: "flex-1 border-0",
    readOnly: true,
  });
  const input = tree.type(tree.props);
  assert.equal(input.props["data-slot"], "input-group-control");
  assert.equal(input.props.readOnly, true);
  assert.match(input.props.className, /flex-1/);
  assert.match(input.props.className, /border-0/);
  assert.equal(input.props.className.includes("pl-control-padding-with-icon"), false);
});

test("textarea icons preserve address placeholder, native form attributes and accessible error linkage", () => {
  const ref = { current: null };
  const onChange = () => {};
  for (const leftIcon of [undefined, icon]) {
    const tree = createElement(Textarea, {
      leftIcon,
      ref,
      onChange,
      id: "address",
      name: "address",
      placeholder: "12 Market Road",
      rows: 3,
      maxLength: 240,
      required: true,
      "aria-invalid": true,
      "aria-describedby": "address-error",
    });
    const html = renderToStaticMarkup(tree);
    assert.match(html, /placeholder="12 Market Road"/);
    assert.match(html, /required=""/);
    assert.match(html, /rows="3"/);
    assert.match(html, /maxLength="240"/);
    const counterId = html.match(/aria-describedby="address-error ([^"]+)"/)?.[1];
    assert.ok(counterId);
    assert.ok(html.includes(`id="${counterId}"`));
    assert.match(html, /0 of 240 characters/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /data-slot="textarea-counter"/);
    assert.doesNotMatch(html, /\bpb-9\b/);
    assert.doesNotMatch(html, /leftIcon=/i);
    if (leftIcon) {
      assert.match(html, /data-slot="textarea-left-icon" aria-hidden="true"/);
      assert.match(html, /\bpl-control-padding-with-icon-standard\b/);
    }
  }
});

test("textarea counts entered and preset text with or without a limit", () => {
  const render = (props) => renderToStaticMarkup(createElement(Textarea, props));
  assert.match(render({ value: "tea", maxLength: 6, readOnly: true }), /3 of 6 characters/);
  assert.match(render({ defaultValue: "tea\r\niced" }), /8 characters/);
  assert.match(render({ placeholder: "Example" }), /0 characters/);
});
