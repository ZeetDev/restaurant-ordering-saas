import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { authDemoContact, authDemoDestination, authDemoPassword } from "../data/static/auth.ts";
import { businessCountries, businessCurrencies } from "../data/static/business-locales.ts";

import { validateLiveCredentials } from "./auth/validation.ts";
import { validateBusinessLocale } from "./business-money.ts";

const require = createRequire(import.meta.url);
function load(file, name, props = {}, preview = true) {
  const source = readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const values = [];
  const destinations = [];
  let cursor = 0;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    requestAnimationFrame: () => {},
    require(specifier) {
      assert.doesNotMatch(
        specifier,
        /owner-setup|restaurant-preview|auth-preview|owner-onboarding/,
        "auth design must not depend on persisted demo identities",
      );
      if (specifier === "react/jsx-runtime") return require(specifier);
      if (specifier === "react")
        return {
          useState(initial) {
            const index = cursor++;
            if (!(index in values))
              values[index] = typeof initial === "function" ? initial() : initial;
            return [
              values[index],
              (value) => {
                values[index] = typeof value === "function" ? value(values[index]) : value;
              },
            ];
          },
          useRef: () => ({ current: null }),
          useEffect: () => {},
        };
      if (specifier === "@/lib/auth/validation") return { validateLiveCredentials };
      if (specifier === "@/lib/deployment-mode") return { previewMode: preview };
      if (specifier === "@/data/static/auth")
        return { authDemoContact, authDemoPassword, authDemoDestination };
      if (specifier === "next/navigation")
        return { useRouter: () => ({ push: (href) => destinations.push(href) }) };
      if (specifier.endsWith("/haptics")) return { hapticFeedback() {} };
      if (specifier === "@/lib/business-money") return { validateBusinessLocale };
      if (specifier === "@/data/static/business-locales")
        return { businessCountries, businessCurrencies };
      if (specifier === "next/link") return { __esModule: true, default: "Link" };
      if (specifier.endsWith("auth-field"))
        return {
          AuthField: "AuthField",
          AuthActionError: "AuthActionError",
          fieldDescription: () => undefined,
        };
      return new Proxy({}, { get: (_target, key) => String(key) });
    },
    get localStorage() {
      throw new Error("auth must not access localStorage");
    },
    get sessionStorage() {
      throw new Error("auth must not access sessionStorage");
    },
  });
  return {
    render: () => {
      cursor = 0;
      return exports[name](props);
    },
    exports,
    destinations,
  };
}
function find(node, type) {
  if (Array.isArray(node)) return node.flatMap((child) => find(child, type));
  if (!node || typeof node !== "object") return [];
  return [
    ...(node.type === type ? [node] : []),
    ...find(node.props?.children, type),
    ...find(node.props?.render, type),
  ];
}
function setField(screen, type, id, value) {
  find(screen.render(), type)
    .find((node) => node.props.id === id)
    .props.onChange({ target: { value } });
}
const submit = (screen) => find(screen.render(), "form")[0].props.onSubmit({ preventDefault() {} });

test("incorrect demo credentials stay on the sign-in form without creating a session", () => {
  const screen = load("auth/sign-in-form.tsx", "SignInForm");
  setField(screen, "Input", "sign-in-email", "owner@example.com");
  setField(screen, "PasswordInput", "sign-in-password", "SecretRiver2026");
  submit(screen);
  assert.match(find(screen.render(), "AuthActionError")[0].props.message, /incorrect/);
  assert.deepEqual(screen.destinations, []);
});

test("test credentials open only the preview workspace and clear the entered password", () => {
  for (const preview of [true, false]) {
    const screen = load("auth/sign-in-form.tsx", "SignInForm", {}, preview);
    setField(screen, "Input", "sign-in-email", ` ${authDemoContact.toUpperCase()} `);
    setField(screen, "PasswordInput", "sign-in-password", authDemoPassword);
    submit(screen);
    assert.deepEqual(screen.destinations, preview ? [authDemoDestination] : []);
    if (preview) assert.equal(find(screen.render(), "PasswordInput")[0].props.value, "");
  }
});

test("registration starts with account details and never requests a business locale", () => {
  const screen = load("owner/owner-signup-form.tsx", "OwnerSignupForm");
  assert.equal(find(screen.render(), "SignupLocationFields").length, 0);
  setField(screen, "Input", "signup-name", "Alex Morgan");
  setField(screen, "Input", "signup-email", "alex@example.com");
  setField(screen, "PasswordInput", "signup-password", "RiverTable2026!");
  setField(screen, "PasswordInput", "signup-confirmation", "RiverTable2026!");
  submit(screen);
  assert.deepEqual(screen.destinations, ["/onboarding?step=restaurant"]);
  assert.equal(find(screen.render(), "PasswordInput")[0].props.value, "");
  const fresh = load("owner/owner-signup-form.tsx", "OwnerSignupForm");
  assert.equal(find(fresh.render(), "SignupLocationFields").length, 0);
  assert.equal(find(fresh.render(), "Input").length, 2);
  assert.equal(find(fresh.render(), "Input")[0].props.value, "");
});

test("recovery preserves only the entered email and allows changing it without a stored identity", () => {
  const screen = load("auth/password-recovery-form.tsx", "PasswordRecoveryForm");
  setField(screen, "Input", "recovery-contact", "alex@example.com");
  const before = Date.now();
  submit(screen);
  const result = screen.render();
  assert.equal(find(result, "InputGroupInput")[0].props.value, "alex@example.com");
  assert.equal(find(result, "InputGroupInput")[0].props.readOnly, true);
  assert.ok(find(result, "AuthResendButton")[0].props.retryAt >= before + 60_000);
  find(result, "InputGroupButton")[0].props.onClick();
  assert.equal(find(screen.render(), "Input")[0].props.value, "alex@example.com");
});

test("password form never consumes a demo token or reports an unverified update", () => {
  const screen = load("auth/password-setup.tsx", "PasswordSetup", { kind: "reset" });
  setField(screen, "PasswordInput", "setup-password", "RiverTable2026!");
  setField(screen, "PasswordInput", "setup-confirmation", "RiverTable2026!");
  submit(screen);
  assert.match(find(screen.render(), "AuthActionError")[0].props.message, /unavailable/);
});

test("field errors replace hints and accessible descriptions return to hints after correction", () => {
  const { exports } = load("auth/auth-field.tsx", "AuthField");
  const props = { id: "password", label: "Password", hint: "Use 12 characters", children: null };
  const normal = exports.AuthField(props);
  assert.equal(find(normal, "FieldDescription").length, 1);
  assert.equal(find(normal, "FieldError").length, 0);
  const invalid = exports.AuthField({ ...props, error: "Password is too short" });
  assert.equal(find(invalid, "FieldDescription").length, 0);
  assert.equal(find(invalid, "FieldError").length, 1);
  assert.equal(exports.fieldDescription("password", "Too short", true), "password-error");
  assert.equal(exports.fieldDescription("password", undefined, true), "password-help");
  assert.equal(exports.fieldDescription("password"), undefined);
});
