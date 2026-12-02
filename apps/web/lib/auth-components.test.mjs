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
  const label = (tree) =>
    elements(tree, (node) => node.type === "label" || node.props?.as === "label")[0];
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

test("auth validation stays compact, retains inline errors, and reviews the latest invalid field", () => {
  const source = readFileSync(
    new URL("../components/auth/auth-snackbar.tsx", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const refs = [];
  const effects = [];
  const notices = [];
  const focused = [];
  const haptics = [];
  let cursor = 0;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    document: { getElementById: (id) => ({ focus: () => focused.push(id) }) },
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react")
        return {
          useId: () => "auth-validation",
          useRef(initial) {
            return (refs[cursor++] ??= { current: initial });
          },
          useCallback: (callback) => callback,
          useEffect: (effect) => effects.push(effect),
        };
      if (name.endsWith("/sonner"))
        return {
          toast: {
            warning: (message, options) => notices.push({ message, ...options }),
            dismiss() {},
          },
        };
      if (name.endsWith("/haptics")) return { hapticFeedback: (kind) => haptics.push(kind) };
      return { FormValidationSummary: "FormValidationSummary", SnackbarIcon: "SnackbarIcon" };
    },
  });
  function render(errors, submission) {
    cursor = 0;
    const summary = exports.AuthValidationSummary({ errors, submission, prefix: "signup" });
    for (const effect of effects.splice(0)) effect();
    return summary;
  }
  const errors = {
    name: "Enter your name.",
    email: "Enter a valid email address.",
    password: "Use 12–128 characters with a letter and number.",
  };
  const summary = render(errors, 1);
  assert.equal(summary.props.errors, errors, "inline error descriptions remain intact");
  summary.props.onInvalid(Object.values(errors).join(" "), "signup-name");
  assert.equal(notices.at(-1).message, "Check the highlighted fields");
  assert.equal(
    notices.at(-1).description,
    undefined,
    "the snackbar must not repeat every field error",
  );
  notices.at(-1).action.onClick();
  assert.deepEqual(focused, ["signup-name"]);
  render({ email: errors.email }, 1);
  notices.at(-1).action.onClick();
  assert.deepEqual(focused, ["signup-name", "signup-email"]);
  assert.deepEqual(haptics, ["error"], "editing and notification updates must stay quiet");
  notices.at(-1).onDismiss("auth-validation", "close");
  assert.deepEqual(haptics, ["error", "selection"]);
});
