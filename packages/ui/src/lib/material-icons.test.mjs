import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import process from "node:process";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { cn } from "./m3e/cn.ts";

const require = createRequire(new URL("../../package.json", import.meta.url));
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { Icon: Iconify } = require("@iconify/react/offline");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const url = new URL(`../components/m3e/${name}`, import.meta.url);
  const source = readFileSync(url, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  cache.set(name, exports);
  runInNewContext(compiled, {
    exports,
    process,
    console,
    require(specifier) {
      if (specifier === "../../lib/m3e/cn") return { cn };
      if (specifier.startsWith("./")) return load(`${specifier.slice(2)}.ts`);
      return require(specifier);
    },
  });
  return exports;
}
const { Icon } = load("icon.tsx");

test("all bundled Material glyphs and aliases render offline, including both fill states", () => {
  for (const file of ["icon-data.ts", "icon-data.app.ts"]) {
    const data = load(file).default;
    for (const name of [...Object.keys(data.icons), ...Object.keys(data.aliases ?? {})]) {
      const html = renderToStaticMarkup(createElement(Iconify, { icon: `${data.prefix}:${name}` }));
      assert.match(html, /<svg[^>]*>.*<path/, `${file}: ${name} must resolve to a real SVG`);
    }
  }
});

test("selection-ready icons retain distinct outline and filled glyphs without a size override", () => {
  const icon = Icon({ name: "shopping_bag", className: "size-5" });
  const html = renderToStaticMarkup(icon);
  assert.equal(icon.props["aria-hidden"], true);
  assert.ok(!("width" in icon.props.style));
  assert.match(icon.props.className, /size-5/);
  assert.doesNotMatch(icon.props.className, /size-6/);
  assert.equal((html.match(/<svg/g) ?? []).length, 2);
  const paths = [...html.matchAll(/<path[^>]* d="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(paths.length, 2);
  assert.notEqual(paths[0], paths[1]);
});

test("explicit fill and pixel sizes remain available for fixed feedback icons", () => {
  for (const fill of [false, true]) {
    const icon = Icon({ name: "shopping_bag", fill, size: 32 });
    assert.equal(icon.props.width, 32);
    assert.equal(icon.props.height, 32);
    const html = renderToStaticMarkup(icon);
    assert.equal((html.match(/<svg/g) ?? []).length, 1);
    assert.doesNotMatch(html, /m3-icon-auto/);
  }
});
