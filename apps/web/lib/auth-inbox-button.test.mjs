import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { emailInboxes } from "../data/static/email-inboxes.ts";

import { emailInbox } from "./email-inbox.ts";

const require = createRequire(import.meta.url);
const compiled = ts.transpileModule(
  readFileSync(new URL("../components/auth/auth-inbox-button.tsx", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
).outputText;
const exports = {};
runInNewContext(compiled, {
  exports,
  require(specifier) {
    if (specifier === "react/jsx-runtime") return require(specifier);
    if (specifier === "@/lib/email-inbox") return { emailInbox };
    if (specifier === "@/data/static/email-inboxes") return { emailInboxes };
    return new Proxy({}, { get: (_target, key) => String(key) });
  },
});

test("every valid email opens the provider dropdown before any navigation", () => {
  for (const domain of [
    ...emailInboxes.flatMap((provider) => provider.domains),
    "restaurant.example",
  ]) {
    const menu = exports.AuthInboxButton({ email: ` Test@${domain} ` });
    assert.equal(menu.type, "DropdownMenu");
    const [trigger, content] = menu.props.children;
    assert.equal(trigger.props.children, "Open email");
    assert.equal(trigger.props.render.type, "Button");
    assert.equal(trigger.props.render.props.type, "button");
    assert.equal(trigger.props.render.props.href, undefined);
    assert.deepEqual(
      content.props.children.map((item) => item.props.children[1]),
      emailInboxes.map((provider) => provider.name),
    );
  }
});

test("invalid email hides inbox action and custom domains offer a safe provider choice", () => {
  assert.equal(exports.AuthInboxButton({ email: "not-an-email" }), null);
  const menu = exports.AuthInboxButton({ email: "alex@restaurant.example" });
  assert.equal(menu.type, "DropdownMenu");
  const [trigger, content] = menu.props.children;
  for (const item of content.props.children) {
    const icon = item.props.children[0];
    assert.equal(icon.props.alt, "");
    assert.ok(icon.props.src.startsWith("/icons/email/"));
    const svg = readFileSync(new URL(`../public${icon.props.src}`, import.meta.url), "utf8");
    assert.match(svg, /<svg/);
    assert.doesNotMatch(svg, /<script|<foreignObject|onload=|javascript:/i);
    assert.equal(item.props.render.props.target, "_blank");
    assert.equal(item.props.render.props.rel, "noopener noreferrer");
  }
  assert.equal(trigger.props.render.props.type, "button");
  assert.deepEqual(
    content.props.children.map((item) => item.props.render.props.href),
    emailInboxes.map((provider) => provider.href),
  );
});
