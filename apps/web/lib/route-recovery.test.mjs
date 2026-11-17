import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

const require = createRequire(import.meta.url);
const { ErrorBoundaryHandler } = require("next/dist/client/components/error-boundary.js");

for (const route of ["(public)/r/[restaurantSlug]", "(staff)/cashier"]) {
  test(`${route} Try again refreshes failed content through the installed Next boundary`, () => {
    const source = readFileSync(new URL(`../app/${route}/error.tsx`, import.meta.url), "utf8");
    const compiled = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const exports = {};
    runInNewContext(compiled, {
      exports,
      require(name) {
        if (name === "react/jsx-runtime") return require(name);
        if (name === "react") return { useEffect() {} };
        if (name === "next/navigation") return { usePathname: () => "/r/spice-garden/cart" };
        // Shallow rendering: real route component and event handlers, inert visual primitives.
        return new Proxy({}, { get: (_, key) => String(key) });
      },
    });
    let refreshes = 0;
    const boundary = new ErrorBoundaryHandler({ pathname: "/test" });
    boundary.context = { refresh: () => refreshes++ };
    boundary.state.error = { thrownValue: new Error("Transient page failure") };
    boundary.setState = (patch) => Object.assign(boundary.state, patch);
    const tree = exports.default({
      error: new Error("Transient page failure"),
      retry: boundary.retry,
    });
    function retryButton(node) {
      if (!node || typeof node !== "object") return;
      if (node.type === "Button" && node.props.children === "Try again") return node;
      for (const child of Object.values(node.props ?? {}).flat()) {
        const result = retryButton(child);
        if (result) return result;
      }
    }
    const button = retryButton(tree);
    assert.ok(button, "the fallback exposes a retry action");
    button.props.onClick();
    assert.equal(refreshes, 1, "retry asks Next to re-fetch, rather than only resetting state");
    assert.equal(boundary.state.error, null);
  });
}
