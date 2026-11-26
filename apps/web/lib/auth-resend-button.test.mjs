import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

const require = createRequire(import.meta.url);
const compiled = ts.transpileModule(
  readFileSync(new URL("../components/auth/auth-resend-button.tsx", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
).outputText;

function render(remaining, props = {}) {
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require(specifier) {
      if (specifier === "react/jsx-runtime") return require(specifier);
      if (specifier.endsWith("/countdown")) return { useCountdown: () => remaining };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  return exports.AuthResendButton({ retryAt: 60_000, ...props });
}

function find(node, type) {
  if (Array.isArray(node)) return node.flatMap((child) => find(child, type));
  if (!node || typeof node !== "object") return [];
  return [...(node.type === type ? [node] : []), ...find(node.props?.children, type)];
}

test("resend countdown shows minutes and padded seconds without an actionable button", () => {
  const tree = render(60);
  assert.equal(find(tree, "Button").length, 0);
  const digits = find(tree, "SlidingNumber");
  assert.deepEqual(
    digits.map((node) => node.props.value),
    [1, 0],
  );
  assert.equal(digits[1].props.padStart, true);
  assert.equal(find(render(1), "Button").length, 0);
});

test("resend becomes actionable at zero and hides again during the next cooldown", () => {
  const onClick = () => {};
  const button = find(render(0, { onClick, type: "button" }), "Button")[0];
  assert.equal(button.props.children, "Resend link");
  assert.equal(button.props.onClick, onClick);
  assert.equal(button.props.type, "button");
  assert.equal(find(render(60), "Button").length, 0);
});

test("pending resend shows sending feedback and prevents another submission", () => {
  const tree = render(0, { pending: true });
  assert.equal(find(tree, "Button").length, 0);
  assert.equal(find(tree, "Spinner").length, 1);
  assert.equal(find(render(0, { disabled: true }), "Button")[0].props.disabled, true);
});
