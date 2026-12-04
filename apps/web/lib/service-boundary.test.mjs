import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import {
  canOpenRolePanel,
  serviceAccess,
  serviceWorkspaceDestination,
} from "./service-workspace.ts";

const require = createRequire(import.meta.url);
const people = [
  { id: "owner", role: "owner", active: true },
  { id: "floor", role: "floor", active: true },
  { id: "cook", role: "kitchen", active: true },
  { id: "cashier", role: "cashier", active: true },
  { id: "mixed", role: "floor", active: true, responsibilities: ["floor", "cashier"] },
  { id: "manager", role: "manager", active: true },
  { id: "inactive", role: "owner", active: false },
  { id: "pending", role: "owner", active: true, accessReady: false },
];

function compile(file, dependencies) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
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
    require(name) {
      if (name === "react/jsx-runtime") return require(name);
      if (name in dependencies) return dependencies[name];
      if (name === "next/link") return { __esModule: true, default: "Link" };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  return exports;
}

function boundary(query, responsibility, ready = true, staff = people, localActor, scope = "") {
  const component = compile("../components/service/dedicated-workspace-boundary.tsx", {
    react: { createContext: () => "ActorContext", Suspense: "Suspense", useEffect() {} },
    "next/navigation": { useSearchParams: () => new URLSearchParams(query) },
    "@/lib/use-restaurant-preview": {
      useRestaurantPreview: () => ({ staff }),
      useRestaurantPreviewReady: () => ready,
      useRestaurantPreviewScope: () => scope,
    },
    "@/lib/service-workspace": { canOpenRolePanel, serviceAccess, serviceWorkspaceDestination },
  });
  const suspense = component.DedicatedWorkspaceBoundary({
    responsibility,
    localActor,
    children: "protected-workspace",
  });
  return suspense.props.children.type(suspense.props.children.props);
}

test("local panels use the authenticated actor and wait for saved workspace access", () => {
  const local = boundary("staff=owner", "floor", true, people, "floor", "local-workspace");
  assert.equal(admitted(local), true);
  assert.equal(local.props.value, "floor");
  assert.equal(admitted(boundary("staff=owner", "floor", true, people, "floor")), false);
});

function admitted(result) {
  return result.type === "ActorContext" && result.props.children === "protected-workspace";
}

test("only the Owner can enter every panel; staff stay in their primary panel", () => {
  const expected = {
    owner: ["floor", "kitchen", "cashier", "manage"],
    floor: ["floor"],
    cook: ["kitchen"],
    cashier: ["cashier"],
    mixed: ["floor"],
    manager: ["manage"],
  };
  for (const [id, allowed] of Object.entries(expected))
    for (const responsibility of ["floor", "kitchen", "cashier", "manage"]) {
      const result = boundary(`staff=${id}`, responsibility);
      assert.equal(admitted(result), allowed.includes(responsibility), `${id}: ${responsibility}`);
      if (admitted(result)) assert.equal(result.props.value, id);
    }
});

test("invalid, duplicate, inactive and unfinished selectors never become an unbound station", () => {
  for (const query of [
    "staff=",
    "staff=missing",
    "staff=inactive",
    "staff=pending",
    "staff=owner&staff=floor",
  ])
    assert.equal(admitted(boundary(query, "manage")), false, query);
});

test("explicit personas wait for journal hydration and are removed on saved revocation", () => {
  assert.equal(admitted(boundary("staff=owner", "manage", false)), false);
  assert.equal(admitted(boundary("staff=mixed", "floor")), true);
  assert.equal(admitted(boundary("staff=mixed", "cashier")), false);
  const revoked = people.map((person) =>
    person.id === "mixed" ? { ...person, responsibilities: ["floor"] } : person,
  );
  assert.equal(admitted(boundary("staff=mixed", "cashier", true, revoked)), false);
  const deactivated = people.map((person) =>
    person.id === "owner" ? { ...person, active: false } : person,
  );
  assert.equal(admitted(boundary("staff=owner", "manage", true, deactivated)), false);
  const demoted = people.map((person) =>
    person.id === "owner"
      ? { ...person, role: "manager", responsibilities: ["kitchen", "floor", "cashier"] }
      : person,
  );
  assert.equal(admitted(boundary("staff=owner", "manage", true, demoted)), true);
  for (const panel of ["kitchen", "floor", "cashier"])
    assert.equal(admitted(boundary("staff=owner", panel, true, demoted)), false);
});

test("ordinary station demos keep their existing unbound behavior", () => {
  for (const responsibility of ["floor", "kitchen", "cashier", "manage"]) {
    const result = boundary("", responsibility, false);
    assert.equal(admitted(result), true);
    assert.equal(result.props.value, undefined);
  }
});

test("dedicated operational shells pass the selected actor into guarded providers", () => {
  for (const [folder, shell] of [
    ["floor-staff", "FloorStaff"],
    ["kitchen", "Kitchen"],
    ["cashier", "Cashier"],
  ]) {
    const component = compile(`../components/${folder}/${folder}-shell.tsx`, {
      "@/components/service/dedicated-workspace-boundary": {
        useDedicatedActor: () => "mixed",
      },
    });
    const tree = component[`${shell}Shell`]({ children: "protected-workspace" });
    assert.equal(tree.props.actorId, "mixed");
  }
});
