import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { adminStaffSeed } from "../data/static/admin-staff.ts";
import { rolePanels } from "../data/static/role-panels.ts";

import { canOpenRolePanel, canSwitchRolePanels } from "./service-workspace.ts";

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

function panelLinks(actorId, current = "manage", ready = true, staff = adminStaffSeed) {
  const compiled = ts.transpileModule(
    readFileSync(new URL("../components/service/role-panel-links.tsx", import.meta.url), "utf8"),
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
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name === "next/link") return { __esModule: true, default: "Link" };
      if (name === "@workspace/ui/components/m3e/sidebar")
        return { useSidebar: () => ({ state: "expanded", isMobile: false }) };
      if (name === "@/lib/service-workspace") return { canOpenRolePanel, canSwitchRolePanels };
      if (name === "@/lib/deployment-mode") return { localDemoMode: false };
      if (name === "@/data/static/role-panels") return { rolePanels };
      if (name === "./dedicated-workspace-boundary") return { useDedicatedActor: () => actorId };
      if (name === "@/lib/use-restaurant-preview")
        return {
          useRestaurantPreview: () => ({ staff }),
          useRestaurantPreviewReady: () => ready,
        };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  const tree = exports.RolePanelLinks({
    memberId: "aarav-owner",
    restaurantName: "Spice Garden",
    current,
  });
  if (!tree) return [];
  return tree.props.children.map(({ props }) => ({
    href: props.render.props.href,
    active: props.active,
  }));
}

test("only the main Owner sees panel shortcuts, retaining their identity in every panel", () => {
  assert.deepEqual(
    Array.from(panelLinks(undefined), ({ href }) => href),
    rolePanels.map((panel) => `${panel.href}?staff=aarav-owner`),
  );
  assert.deepEqual(Array.from(panelLinks("riya-floor", "floor")), []);
  assert.deepEqual(Array.from(panelLinks("amit-manager")), []);
  const mixed = adminStaffSeed.map((member) =>
    member.id === "riya-floor" ? { ...member, responsibilities: ["floor", "cashier"] } : member,
  );
  assert.deepEqual(Array.from(panelLinks("riya-floor", "floor", true, mixed)), []);
  for (const current of ["manage", "kitchen", "floor", "cashier"])
    assert.deepEqual(
      Array.from(panelLinks("aarav-owner", current), ({ href, active }) => [href, active]),
      rolePanels.map((panel) => [`${panel.href}?staff=aarav-owner`, panel.permission === current]),
    );
  for (const patch of [{ active: false }, { accessReady: false }]) {
    const revoked = mixed.map((member) =>
      member.id === "riya-floor" ? { ...member, ...patch } : member,
    );
    assert.deepEqual(Array.from(panelLinks("riya-floor", "floor", true, revoked)), []);
  }
  assert.deepEqual(Array.from(panelLinks("missing")), []);
  assert.deepEqual(Array.from(panelLinks("aarav-owner", "manage", false)), []);
  for (const patch of [{ role: "manager" }, { active: false }, { accessReady: false }]) {
    const changed = adminStaffSeed.map((member) =>
      member.id === "aarav-owner" ? { ...member, ...patch } : member,
    );
    assert.deepEqual(Array.from(panelLinks("aarav-owner", "kitchen", true, changed)), []);
  }
});
