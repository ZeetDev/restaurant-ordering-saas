import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { authEntryRoutes } from "./auth-preview.ts";

const require = createRequire(import.meta.url);
function loadComponent(file) {
  const source = readFileSync(new URL(`../components/auth/${file}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  let sequence = 0;
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react")
        return {
          useId: () => `test-${sequence++}`,
          useRef: () => ({ current: null }),
          useState: (initial) => [initial, () => {}],
        };
      if (name === "next/link") return { __esModule: true, default: "Link" };
      if (name === "@/lib/auth-preview") return { authEntryRoutes };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  return exports;
}
function elements(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => elements(child, predicate));
  if (!node || typeof node !== "object") return [];
  return [
    ...(predicate(node) ? [node] : []),
    ...elements(node.props?.children, predicate),
    ...elements(node.props?.render, predicate),
  ];
}

test("multiple personal access links have distinct labels and help descriptions", () => {
  const { AuthLinkTools } = loadComponent("auth-link-tools.tsx");
  const first = AuthLinkTools({ path: "/accept-invite?token=first" });
  const second = AuthLinkTools({ path: "/accept-invite?token=second" });
  const input = (tree) => elements(tree, (node) => node.type === "Input")[0];
  const label = (tree) => elements(tree, (node) => node.type === "label")[0];
  assert.notEqual(input(first).props.id, input(second).props.id);
  for (const tree of [first, second]) {
    assert.equal(label(tree).props.htmlFor, input(tree).props.id);
    assert.equal(
      elements(tree, (node) => node.props?.id === input(tree).props["aria-describedby"]).length,
      1,
    );
  }
});

test("used and expired sample links keep demo sign-in and recovery while owner links retain owner entry", () => {
  const { AuthLinkFeedback } = loadComponent("auth-feedback.tsx");
  const hrefs = (tree) =>
    elements(tree, (node) => node.type === "Link").map((node) => node.props.href);
  const demoUsed = hrefs(AuthLinkFeedback({ issue: "used", kind: "invite", demo: true }));
  assert.ok(demoUsed.includes("/sign-in?preview=demo"));
  assert.ok(demoUsed.includes("/forgot-password?preview=demo"));
  const demoExpired = hrefs(AuthLinkFeedback({ issue: "expired", kind: "reset", demo: true }));
  assert.ok(demoExpired.includes("/forgot-password?preview=demo"));
  const ownerUsed = hrefs(AuthLinkFeedback({ issue: "used", kind: "invite", demo: false }));
  assert.ok(ownerUsed.includes("/sign-in"));
  assert.ok(!ownerUsed.some((href) => href.includes("preview=demo")));
});
