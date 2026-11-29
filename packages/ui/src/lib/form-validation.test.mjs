import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

const require = createRequire(import.meta.url);

function validationHarness() {
  const source = readFileSync(
    new URL("../behavior/form-validation-summary.tsx", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const effects = [];
  const focused = [];
  const handled = { current: 0 };
  const exports = {};
  let committed = false;
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react")
        return { useRef: () => handled, useEffect: (effect) => effects.push(effect) };
      return { Alert: "Alert", AlertTitle: "AlertTitle", AlertDescription: "AlertDescription" };
    },
    document: {
      getElementById(id) {
        assert.equal(
          committed,
          true,
          "the field and its error description must be committed before focus",
        );
        return { focus: () => focused.push(id) };
      },
    },
  });
  return {
    render(props) {
      committed = false;
      return exports.FormValidationSummary(props);
    },
    commit() {
      committed = true;
      for (const effect of effects.splice(0)) effect();
    },
    focused,
  };
}

test("invalid submissions focus the first field only after its error description commits", () => {
  const view = validationHarness();
  view.render({
    errors: { contact: "Enter your email.", password: "Enter your password." },
    prefix: "login",
    submission: 1,
  });
  assert.deepEqual(view.focused, []);
  view.commit();
  assert.deepEqual(view.focused, ["login-contact"]);
});

test("repeated invalid submissions remount the alert even when errors and focused field are unchanged", () => {
  const view = validationHarness();
  const props = { errors: { contact: "Enter your email." }, prefix: "login", submission: 1 };
  const first = view.render(props);
  view.commit();
  const repeated = view.render({ ...props, submission: 2 });
  view.commit();
  assert.equal(first.props.role, "alert");
  assert.equal(repeated.props["aria-atomic"], "true");
  assert.notEqual(first.key, repeated.key);
  assert.deepEqual(view.focused, ["login-contact", "login-contact"]);
});

test("editing fields and ordinary rerenders never steal focus", () => {
  const view = validationHarness();
  view.render({
    errors: { contact: "Enter your email.", password: "Enter your password." },
    prefix: "login",
    submission: 1,
  });
  view.commit();
  view.render({ errors: { password: "Enter your password." }, prefix: "login", submission: 1 });
  view.commit();
  const empty = view.render({ errors: {}, prefix: "login", submission: 1 });
  view.commit();
  assert.equal(empty, null);
  assert.deepEqual(view.focused, ["login-contact"]);
});

test("alternative validation feedback retains focus, repeats on submit, and stays quiet during edits", () => {
  const view = validationHarness();
  const feedback = [];
  const props = {
    errors: { email: "Enter your email." },
    prefix: "auth",
    submission: 1,
    onInvalid: (message, first) => feedback.push([message, first]),
  };
  assert.equal(view.render(props), null);
  view.commit();
  view.render({ ...props, errors: { email: "Use a valid email." } });
  view.commit();
  assert.equal(feedback.length, 1);
  view.render({ ...props, submission: 2 });
  view.commit();
  assert.deepEqual(feedback, [
    ["Enter your email.", "auth-email"],
    ["Enter your email.", "auth-email"],
  ]);
  assert.deepEqual(view.focused, ["auth-email", "auth-email"]);
});
