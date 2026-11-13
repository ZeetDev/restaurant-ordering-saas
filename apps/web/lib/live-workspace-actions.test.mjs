import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import * as workspaceModel from "./live/workspace-model.ts";

const require = createRequire(import.meta.url);

function fixture() {
  return {
    restaurant: { id: crypto.randomUUID(), version: 3, orderingEnabled: false },
    member: { id: crypto.randomUUID(), role: "owner", active: true },
    menu: [],
    tables: [],
    team: [],
  };
}

function harness({
  workspace = fixture(),
  user = { id: crypto.randomUUID(), email_confirmed_at: "2026-11-12T00:00:00Z" },
  error = null,
  live = true,
} = {}) {
  const calls = [];
  const revalidated = [];
  const code = ts.transpileModule(
    readFileSync(new URL("./live/workspace-actions.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } },
  ).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    crypto,
    FormData,
    require(name) {
      if (name === "@/lib/auth/config") return { isLiveMode: () => live };
      if (name === "next/cache") return { revalidatePath: (path) => revalidated.push(path) };
      if (name === "@/lib/supabase/server")
        return {
          createSupabaseServerClient: async () => ({
            auth: { getUser: async () => ({ data: { user }, error: null }) },
            rpc: async (name, args) => {
              calls.push(JSON.parse(JSON.stringify({ name, args })));
              return { error };
            },
          }),
        };
      if (name === "./workspace") return { getLiveWorkspace: async () => workspace };
      if (name === "./workspace-model") return workspaceModel;
      return require(name);
    },
  });
  return { actions: exports, calls, revalidated, workspace };
}

function data(fields = {}) {
  const form = new FormData();
  for (const [field, value] of Object.entries(fields)) form.set(field, String(value));
  return form;
}

test("live profile actions ignore forged tenant/owner inputs and use the verified workspace revision", async () => {
  const app = harness();
  const result = await app.actions.saveRestaurantProfileAction(
    data({
      version: 3,
      restaurantId: "other-tenant",
      ownerId: "other-owner",
      name: "My Café",
      outlet: "Main",
      phone: "9876543210",
      address: "12 Main Street",
    }),
  );
  assert.equal(result.ok, true);
  assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].name, "save_restaurant_profile");
  assert.equal(app.calls[0].args.p_restaurant_id, app.workspace.restaurant.id);
  assert.equal(app.calls[0].args.p_expected_version, 3);
  assert.equal(app.calls[0].args.ownerId, undefined);
  assert.deepEqual(app.revalidated, ["/workspace", "/onboarding"]);
});

test("unauthenticated, nonowner and stale saves cannot reach a database mutation", async () => {
  const input = data({ version: 3, count: 4, seats: 4 });
  for (const workspace of [
    null,
    { ...fixture(), member: { role: "floor", active: true } },
    { ...fixture(), restaurant: { id: crypto.randomUUID(), version: 4 } },
  ]) {
    const app = harness({ workspace });
    assert.equal((await app.actions.saveRestaurantTablesAction(input)).ok, false);
    assert.equal(app.calls.length, 0);
  }
});

test("menu validation preserves paise and members can change only their own presentation preference", async () => {
  const app = harness();
  const itemId = crypto.randomUUID();
  assert.equal(
    (
      await app.actions.addMenuItemAction(
        data({ version: 3, id: itemId, name: "Coffee", category: "Drinks", price: "19.99" }),
      )
    ).ok,
    true,
  );
  assert.equal(app.calls[0].args.p_price_minor, 1999);
  assert.equal(app.calls[0].args.p_item_id, itemId);
  const floorWorkspace = {
    ...fixture(),
    member: { id: crypto.randomUUID(), role: "floor", active: true },
  };
  const floor = harness({ workspace: floorWorkspace });
  assert.equal(
    (
      await floor.actions.saveWorkspacePreferenceAction(
        data({ view: "combined", restaurantId: "forged", userId: "forged" }),
      )
    ).ok,
    true,
  );
  assert.equal(floor.calls[0].args.p_restaurant_id, floorWorkspace.restaurant.id);
  assert.equal(floor.calls[0].args.p_user_id, undefined);
  assert.equal(
    (await floor.actions.saveWorkspacePreferenceAction(data({ view: "owner" }))).ok,
    false,
  );
  assert.equal(floor.calls.length, 1);
});

test("database failures do not become false success or leak SQL detail", async () => {
  const app = harness({ error: { code: "40001", message: "SQL SECRET INTERNAL DETAIL" } });
  const result = await app.actions.completeWorkspaceSetupAction(data({ version: 3 }));
  assert.equal(result.ok, false);
  assert.match(result.error, /changed.*Refresh/);
  assert.doesNotMatch(result.error, /SQL SECRET/);
  assert.deepEqual(app.revalidated, []);
});

test("workspace bootstrap requires provider-verified email and never accepts caller identity", async () => {
  for (const user of [null, { id: crypto.randomUUID(), email_confirmed_at: null }]) {
    const app = harness({ user });
    assert.equal((await app.actions.bootstrapWorkspaceAction()).ok, false);
    assert.equal(app.calls.length, 0);
  }
  const app = harness();
  assert.equal((await app.actions.bootstrapWorkspaceAction()).ok, true);
  assert.deepEqual(app.calls, [{ name: "bootstrap_restaurant_workspace" }]);
});

test("explicit design previews cannot bootstrap or mutate real workspaces", async () => {
  const app = harness({ live: false });
  assert.equal((await app.actions.bootstrapWorkspaceAction()).ok, false);
  assert.equal((await app.actions.completeWorkspaceSetupAction(data({ version: 3 }))).ok, false);
  assert.equal(
    (await app.actions.saveWorkspacePreferenceAction(data({ view: "combined" }))).ok,
    false,
  );
  assert.deepEqual(app.calls, []);
});

test("duplicate form revisions cannot bypass stale-save protection", async () => {
  const app = harness();
  const form = data({ version: 3 });
  form.append("version", "3");
  assert.equal((await app.actions.completeWorkspaceSetupAction(form)).ok, false);
  assert.deepEqual(app.calls, []);
});
