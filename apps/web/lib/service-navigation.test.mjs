import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

const require = createRequire(import.meta.url);

function stationLink(query, href) {
  const source = readFileSync(
    new URL("../components/service/dedicated-workspace-link.tsx", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    URL,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react") return { Suspense: "Suspense" };
      if (name === "next/link") return { __esModule: true, default: "Link" };
      if (name === "next/navigation") return { useSearchParams: () => new URLSearchParams(query) };
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  const boundary = exports.DedicatedWorkspaceLink({ href, children: "Go" });
  const link = boundary.props.children.type(boundary.props.children.props);
  return { href: link.props.href, fallback: boundary.props.fallback };
}

test("dedicated station navigation retains the same explicit preview person", () => {
  for (const href of ["/kitchen", "/floor-staff/history", "/cashier/settings", "/admin/menu"])
    assert.equal(stationLink("staff=aarav-owner", href).href, `${href}?staff=aarav-owner`);
  assert.equal(
    stationLink("staff=riya-floor", "/floor-staff/tables/7?tab=bill#visit").href,
    "/floor-staff/tables/7?tab=bill&staff=riya-floor#visit",
  );
});

test("invalid or duplicate preview selectors are preserved rather than becoming Owner", () => {
  for (const query of ["staff=", "staff=missing", "staff=aarav-owner&staff=riya-floor"])
    assert.equal(stationLink(query, "/admin").href, `/admin?${query}`);
});

test("station navigation never rewrites customer, external or explicitly selected destinations", () => {
  for (const href of [
    "/r/spice-garden",
    "https://example.com/kitchen",
    "/service?staff=kiran-kitchen",
    "/cashier?staff=nikhil-cashier",
  ])
    assert.equal(stationLink("staff=aarav-owner", href).href, href);
  assert.equal(stationLink("", "/kitchen").href, "/kitchen");
});

test("unhydrated station navigation cannot fall back to a different preview person", () => {
  const fallback = stationLink("staff=aarav-owner", "/kitchen").fallback;
  assert.equal(fallback.type, "span");
  assert.equal(fallback.props["aria-disabled"], "true");
  assert.equal(fallback.props.href, undefined);
});

function combinedLink(query) {
  const source = readFileSync(
    new URL("../components/service/workspace-preference.tsx", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  let scope;
  let selected;
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "react") return { Suspense: "Suspense" };
      if (name === "next/link") return { __esModule: true, default: "Link" };
      if (name === "next/navigation") return { useSearchParams: () => new URLSearchParams(query) };
      if (name === "@/lib/service-workspace")
        return { serviceWorkspaceScope: (value) => JSON.stringify(value) };
      if (name === "@/lib/use-service-workspace")
        return {
          useServiceWorkspace(value) {
            scope = JSON.parse(value);
            return { ready: true, setView: (next) => (selected = next) };
          },
        };
      if (name === "@/lib/use-restaurant-preview")
        return {
          useRestaurantPreview: () => ({
            staff: [
              { id: "aarav-owner", role: "owner", active: true, outlet: "main-outlet" },
              { id: "kiran-kitchen", role: "kitchen", active: true, outlet: "main-outlet" },
              { id: "inactive", role: "floor", active: false, outlet: "main-outlet" },
              {
                id: "pending",
                role: "cashier",
                active: true,
                accessReady: false,
                outlet: "main-outlet",
              },
            ],
          }),
        };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  const boundary = exports.CombinedWorkspaceLink({ memberId: "kiran-kitchen" });
  const person = boundary.props.children.type(boundary.props.children.props);
  if (!person) return null;
  const button = person.type(person.props);
  button.props.onClick();
  return { href: button.props.render.props.href, scope, selected };
}

test("Owner can return from a dedicated Kitchen panel to their own combined workspace", () => {
  const result = combinedLink("staff=aarav-owner");
  assert.equal(result.href, "/service?staff=aarav-owner");
  assert.equal(result.scope.userId, "aarav-owner");
  assert.equal(result.scope.role, "owner");
  assert.equal(result.selected, "combined");
  assert.equal(combinedLink("").href, "/service?staff=kiran-kitchen");
});

test("invalid, inactive, unfinished and ambiguous selectors never fall back to a station persona", () => {
  for (const query of [
    "staff=",
    "staff=missing",
    "staff=inactive",
    "staff=pending",
    "staff=aarav-owner&staff=kiran-kitchen",
  ])
    assert.equal(combinedLink(query), null);
});
