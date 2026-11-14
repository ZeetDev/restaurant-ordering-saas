import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { businessCountries } from "../data/static/business-locales.ts";

const require = createRequire(import.meta.url);
const actionNames = [
  "signInAction",
  "signUpAction",
  "forgotPasswordAction",
  "updatePasswordAction",
  "googleSignInAction",
  "resendVerificationAction",
];

function renderForm(
  name,
  {
    states = {},
    pending = [],
    configured = true,
    sessionReady = true,
    signupStage = "account",
  } = {},
) {
  const actions = Object.fromEntries(
    actionNames.map((action) => [action, Object.assign(async () => ({}), { marker: action })]),
  );
  const dispatches = new Map();
  const compiled = ts.transpileModule(
    readFileSync(new URL("../components/auth/live-auth-forms.tsx", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require(specifier) {
      if (specifier === "react/jsx-runtime") return require(specifier);
      if (specifier === "react")
        return {
          useState: (initial) => [initial === "location" ? signupStage : initial, () => {}],
          useActionState(action, initial) {
            const dispatch = () => {};
            dispatches.set(action.marker, dispatch);
            return [states[action.marker] ?? initial, dispatch, pending.includes(action.marker)];
          },
        };
      if (specifier === "@/lib/auth/actions") return actions;
      if (specifier === "@/data/static/business-locales") return { businessCountries };
      if (specifier === "./auth-field")
        return {
          AuthField: "AuthField",
          AuthActionError: "AuthActionError",
          fieldDescription: (id, error, hint) =>
            [hint && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
        };
      if (specifier === "next/link") return { __esModule: true, default: "Link" };
      if (specifier === "next/image") return { __esModule: true, default: "Image" };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
  });
  function expand(node) {
    if (Array.isArray(node)) return node.map(expand);
    if (!node || typeof node !== "object") return node;
    if (typeof node.type === "function") return expand(node.type(node.props));
    return {
      ...node,
      props: {
        ...node.props,
        children: expand(node.props?.children),
        render: expand(node.props?.render),
      },
    };
  }
  return { tree: expand(exports[name]({ configured, sessionReady })), dispatches };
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

test("email and Google forms use independent server actions and prevent competing pending submissions", () => {
  for (const [component, action] of [
    ["LiveSignInForm", "signInAction"],
    ["LiveSignUpForm", "signUpAction"],
  ]) {
    for (const active of [action, "googleSignInAction"]) {
      const { tree, dispatches } = renderForm(component, { pending: [active] });
      const forms = elements(tree, (node) => node.type === "form");
      assert.ok(forms.some((form) => form.props.action === dispatches.get(action)));
      assert.ok(forms.some((form) => form.props.action === dispatches.get("googleSignInAction")));
      const buttons = elements(
        tree,
        (node) => node.type === "Button" && node.props.type === "submit",
      );
      assert.equal(buttons.length, 2);
      assert.ok(buttons.every((button) => button.props.disabled || button.props.isLoading));
      assert.ok(
        elements(tree, (node) => ["Input", "PasswordInput"].includes(node.type)).every(
          (input) => input.props.disabled,
        ),
      );
    }
  }
});

test("server field errors point to real form controls and preserve linked descriptions", () => {
  for (const [component, action, fields] of [
    ["LiveSignInForm", "signInAction", ["email", "password"]],
    ["LiveSignUpForm", "signUpAction", ["name", "email", "password", "confirmation"]],
    ["LiveForgotPasswordForm", "forgotPasswordAction", ["email"]],
    ["LiveVerifyEmailForm", "resendVerificationAction", ["email"]],
    ["LiveResetPasswordForm", "updatePasswordAction", ["password", "confirmation"]],
  ]) {
    const errors = Object.fromEntries(fields.map((field) => [field, `Correct ${field}`]));
    const { tree } = renderForm(component, { states: { [action]: { errors, submission: 2 } } });
    const summary = elements(tree, (node) => node.type === "FormValidationSummary")[0];
    assert.equal(summary.props.submission, 2);
    for (const field of fields) {
      const id = `${summary.props.prefix}-${field}`;
      const input = elements(
        tree,
        (node) => ["Input", "PasswordInput"].includes(node.type) && node.props.id === id,
      )[0];
      assert.ok(input, `${component} has a control for ${field}`);
      assert.equal(input.props["aria-invalid"], true);
      assert.ok(input.props["aria-describedby"].includes(`${id}-error`));
      const wrapper = elements(
        tree,
        (node) => node.type === "AuthField" && node.props.id === id,
      )[0];
      assert.ok(wrapper.props.label);
      assert.equal(wrapper.props.error, errors[field]);
    }
  }
});

test("missing account configuration and an absent verified reset session disable submission", () => {
  for (const name of [
    "LiveSignInForm",
    "LiveSignUpForm",
    "LiveForgotPasswordForm",
    "LiveResetPasswordForm",
    "LiveVerifyEmailForm",
  ]) {
    const { tree } = renderForm(name, { configured: false });
    const submit = elements(tree, (node) => node.type === "Button" && node.props.type === "submit");
    assert.ok(submit.length);
    assert.ok(submit.every((button) => button.props.disabled));
  }
  const { tree } = renderForm("LiveResetPasswordForm", { sessionReady: false });
  assert.ok(
    elements(tree, (node) => node.type === "Button" && node.props.type === "submit").every(
      (button) => button.props.disabled,
    ),
  );
  assert.ok(
    elements(tree, (node) => node.type === "Link" && node.props.href === "/forgot-password").length,
  );
});

test("signup verification and reset success screens require a successful server action result", () => {
  for (const [component, action] of [
    ["LiveSignUpForm", "signUpAction"],
    ["LiveResetPasswordForm", "updatePasswordAction"],
  ]) {
    const initial = renderForm(component).tree;
    assert.ok(elements(initial, (node) => node.type === "form").length);
    const failed = renderForm(component, {
      states: { [action]: { success: false, message: "Try again", submission: 1 } },
    }).tree;
    assert.ok(elements(failed, (node) => node.type === "form").length);
    const succeeded = renderForm(component, {
      states: {
        [action]: { success: true, message: "Provider accepted this step", submission: 1 },
      },
    }).tree;
    assert.equal(elements(succeeded, (node) => node.type === "form").length, 0);
    assert.ok(
      elements(succeeded, (node) => node.type === "Link" && node.props.href === "/sign-in").length,
    );
  }
});

test("first-time signup collects location before showing owner credentials", () => {
  const { tree } = renderForm("LiveSignUpForm", { signupStage: "location" });
  assert.equal(elements(tree, (node) => node.type === "form").length, 1);
  assert.equal(elements(tree, (node) => ["Input", "PasswordInput"].includes(node.type)).length, 0);
  assert.equal(elements(tree, (node) => node.type === "SignupLocationFields").length, 1);
  const button = elements(
    tree,
    (node) => node.type === "Button" && node.props.type === "submit",
  )[0];
  assert.ok(button);
});
