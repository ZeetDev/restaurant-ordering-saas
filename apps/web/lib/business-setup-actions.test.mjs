import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { emptyBusinessMenuDetails } from "../data/static/business-setup.ts";

import { liveBusinessSnapshot } from "./live/business-setup-adapter.ts";
import { workspaceErrorMessage } from "./live/workspace-model.ts";
import { businessStartingPrice } from "./business-menu-options.ts";
import * as businessMoney from "./business-money.ts";
import * as businessSetup from "./business-setup.ts";

const require = createRequire(import.meta.url);
const itemId = "b2222222-2222-4222-8222-222222222222";
const tableIds = ["b3333333-3333-4333-8333-333333333333", "b4444444-4444-4444-8444-444444444444"];
const menuDraft = (price = "19.99") => ({
  name: "House coffee",
  category: "Coffee",
  price,
  details: structuredClone(emptyBusinessMenuDetails),
});
function fixture(currency = "USD") {
  const member = {
    id: crypto.randomUUID(),
    name: "Morgan Owner",
    email: "owner@example.com",
    role: "owner",
    active: true,
    responsibilities: ["kitchen", "floor", "cashier"],
  };
  return {
    restaurant: {
      id: crypto.randomUUID(),
      version: 3,
      orderingEnabled: false,
      name: "My Café",
      outlet: "Main",
      country: "US",
      currency,
      businessType: "cafe",
      ownerName: member.name,
      email: "hello@example.com",
      phone: "+1 212 555 0123",
      address: "21 Market Street",
      onboardingStep: "menu",
      setupDraft: {},
      setupCompletedAt: null,
    },
    member,
    menu: [],
    tables: [],
    team: [member],
  };
}
function harness({
  workspace = fixture(),
  user = undefined,
  identityError = null,
  error = null,
  live = true,
  workspaces = undefined,
  throwRpc = false,
} = {}) {
  const calls = [];
  const revalidated = [];
  let clients = 0;
  const sequence = workspaces ? [...workspaces] : undefined;
  const identity =
    user === undefined
      ? {
          id: workspace?.member.id ?? crypto.randomUUID(),
          email_confirmed_at: "2026-11-14T00:00:00Z",
        }
      : user;
  const code = ts.transpileModule(
    readFileSync(new URL("./live/business-setup-actions.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } },
  ).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    require(name) {
      if (name === "@/lib/auth/config") return { isLiveMode: () => live };
      if (name === "next/cache") return { revalidatePath: (path) => revalidated.push(path) };
      if (name === "@/lib/business-money") return businessMoney;
      if (name === "@/lib/business-menu-options") return { businessStartingPrice };
      if (name === "@/lib/business-setup") return businessSetup;
      if (name === "./business-setup-adapter") return { liveBusinessSnapshot };
      if (name === "./workspace-model") return { workspaceErrorMessage };
      if (name === "./workspace")
        return { getLiveWorkspace: async () => (sequence?.length ? sequence.shift() : workspace) };
      if (name === "@/lib/supabase/server")
        return {
          createSupabaseServerClient: async () => {
            clients++;
            return {
              auth: { getUser: async () => ({ data: { user: identity }, error: identityError }) },
              rpc: async (name, args) => {
                calls.push(JSON.parse(JSON.stringify({ name, args })));
                if (throwRpc) throw new Error("PRIVATE CONNECTION DETAIL");
                return { error };
              },
            };
          },
        };
      return require(name);
    },
  });
  return { actions: exports, calls, revalidated, workspace, clients: () => clients };
}
const request = (command, version = 3) => ({ version, command });

test("saving a priced choice group derives its starting price and forwards conditional rules", async () => {
  const app = harness();
  const draft = menuDraft("");
  draft.details.optionGroups = [
    {
      id: "size",
      name: "Size",
      required: true,
      multiple: false,
      priceMode: "replace",
      choices: [
        { id: "medium", label: "Medium", price: "6.50" },
        { id: "regular", label: "Regular", price: "4.25" },
      ],
    },
    {
      id: "extras",
      name: "Extras",
      required: false,
      multiple: true,
      choices: [{ id: "syrup", label: "Vanilla syrup", price: "0.50" }],
      choiceRules: [
        {
          id: "extra-for-medium",
          when: {
            match: "all",
            conditions: [{ groupId: "size", choiceId: "medium", operator: "selected" }],
          },
          changes: [{ choiceId: "syrup", price: "0.75" }],
        },
      ],
    },
  ];
  const result = await app.actions.runBusinessSetupAction(
    request({ type: "menuSave", id: itemId, draft }),
  );
  assert.equal(result.ok, true);
  assert.equal(app.calls[0].args.p_price_minor, 425);
  assert.deepEqual(app.calls[0].args.p_details.optionGroups, draft.details.optionGroups);
});

test("custom category changes use the verified workspace and reject preset categories", async () => {
  const app = harness();
  const change = {
    from: "House specials",
    to: "Lunch specials",
    order: ["Fresh eggs", "Lunch specials"],
  };
  const result = await app.actions.runBusinessSetupAction(
    request({ type: "menuCategories", change }),
  );
  assert.equal(result.ok, true);
  assert.deepEqual(app.calls, [
    {
      name: "save_business_menu_categories",
      args: {
        p_restaurant_id: app.workspace.restaurant.id,
        p_expected_version: 3,
        p_order: change.order,
        p_from: change.from,
        p_to: change.to,
      },
    },
  ]);
  const rejected = await app.actions.runBusinessSetupAction(
    request({ type: "menuCategories", change: { from: "Pizza", to: null, order: [] } }),
  );
  assert.equal(rejected.ok, false);
  assert.equal(app.calls.length, 1);
});

test("renaming and deleting a custom category update menu items without changing their identity", () => {
  const item = {
    ...menuDraft(),
    category: "House specials",
    details: { ...emptyBusinessMenuDetails, categories: ["House specials", "Breakfast"] },
  };
  const renamed = businessSetup.changeMenuCategory(item, {
    order: ["Lunch specials"],
    from: "House specials",
    to: "Lunch specials",
  });
  assert.equal(renamed.category, "Lunch specials");
  assert.deepEqual(renamed.details.categories, ["Lunch specials", "Breakfast"]);
  const removed = businessSetup.changeMenuCategory(renamed, {
    order: [],
    from: "Lunch specials",
    to: null,
  });
  assert.equal(removed.category, "Uncategorized");
  assert.deepEqual(removed.details.categories, ["Uncategorized", "Breakfast"]);
  assert.equal(removed.name, item.name);
  assert.equal(removed.price, item.price);
});

test("business setup mutations derive tenant and revision from the verified owner, rejecting forged selectors", async () => {
  const app = harness();
  const command = { type: "menuSave", id: itemId, draft: menuDraft() };
  assert.equal((await app.actions.runBusinessSetupAction(request(command))).ok, true);
  assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].name, "save_business_menu_item");
  assert.equal(app.calls[0].args.p_restaurant_id, app.workspace.restaurant.id);
  assert.equal(app.calls[0].args.p_expected_version, 3);
  assert.equal(app.calls[0].args.p_price_minor, 1999);
  assert.equal(app.calls[0].args.p_item_id, itemId);
  assert.deepEqual(app.revalidated, ["/workspace", "/onboarding"]);
  for (const input of [
    { ...request(command), restaurantId: crypto.randomUUID() },
    { ...request(command), userId: crypto.randomUUID() },
    request({ ...command, role: "owner" }),
    request({ ...command, draft: { ...menuDraft(), currency: "JPY" } }),
  ]) {
    const forged = harness();
    assert.equal((await forged.actions.runBusinessSetupAction(input)).ok, false);
    assert.equal(forged.clients(), 0);
    assert.deepEqual(forged.calls, []);
  }
});

test("unverified, unauthenticated, nonowner, absent and stale workspaces cannot mutate business setup", async () => {
  const original = fixture();
  for (const options of [
    { user: null },
    { user: { id: original.member.id, email_confirmed_at: null } },
    { identityError: { message: "Expired identity" } },
    { workspace: { ...original, member: { ...original.member, role: "floor" } } },
    { workspace: null },
    { workspace: { ...original, restaurant: { ...original.restaurant, version: 4 } } },
  ]) {
    const app = harness(options);
    const result = await app.actions.runBusinessSetupAction(
      request({ type: "menuSave", id: itemId, draft: menuDraft() }),
    );
    assert.equal(result.ok, false);
    assert.deepEqual(app.calls, []);
    assert.deepEqual(app.revalidated, []);
  }
  const preview = harness({ live: false });
  assert.equal(
    (await preview.actions.runBusinessSetupAction(request({ type: "complete" }))).ok,
    false,
  );
  assert.equal(preview.clients(), 0);
});

test("saved currency controls menu and extra precision, including zero-decimal and three-decimal prices", async () => {
  const yen = harness({ workspace: fixture("JPY") });
  const invalid = await yen.actions.runBusinessSetupAction(
    request({ type: "menuSave", id: itemId, draft: menuDraft("19.99") }),
  );
  assert.equal(invalid.ok, false);
  assert.ok(invalid.fieldErrors.price);
  assert.deepEqual(yen.calls, []);
  const kwd = harness({ workspace: fixture("KWD") });
  const draft = menuDraft("1.234");
  draft.details.image = "/images/menu/cover.webp";
  draft.details.galleryImages = ["/images/menu/side.webp"];
  draft.details.optionGroups = [
    {
      id: "extras",
      name: "Extras",
      required: false,
      multiple: true,
      choices: [{ id: "milk", label: "Oat milk", price: "0.125" }],
    },
  ];
  assert.equal(
    (await kwd.actions.runBusinessSetupAction(request({ type: "menuSave", id: itemId, draft }))).ok,
    true,
  );
  assert.equal(kwd.calls[0].args.p_price_minor, 1234);
  assert.equal(kwd.calls[0].args.p_details.image, draft.details.image);
  assert.deepEqual(
    Array.from(kwd.calls[0].args.p_details.galleryImages),
    draft.details.galleryImages,
  );
  assert.equal(kwd.calls[0].args.p_details.optionGroups[0].choices[0].price, "0.125");
  const dollar = harness();
  const badExtra = menuDraft();
  badExtra.details.optionGroups = [
    {
      id: "extras",
      name: "Extras",
      required: false,
      multiple: true,
      choices: [{ id: "milk", label: "Milk", price: "0.001" }],
    },
  ];
  const rejected = await dollar.actions.runBusinessSetupAction(
    request({ type: "menuSave", id: itemId, draft: badExtra }),
  );
  assert.equal(rejected.ok, false);
  assert.ok(rejected.fieldErrors["group-0-choice-0-price"]);
  assert.deepEqual(dollar.calls, []);
});

test("menu editing retains item identity while duplicate names cannot create a second saved item", async () => {
  const workspace = fixture();
  workspace.menu = [
    {
      id: itemId,
      name: "House coffee",
      category: "Coffee",
      price: 19.99,
      priceMinor: 1999,
      details: structuredClone(emptyBusinessMenuDetails),
    },
  ];
  const duplicate = harness({ workspace });
  assert.equal(
    (
      await duplicate.actions.runBusinessSetupAction(
        request({ type: "menuSave", id: crypto.randomUUID(), draft: menuDraft() }),
      )
    ).ok,
    false,
  );
  assert.deepEqual(duplicate.calls, []);
  const editing = harness({ workspace });
  assert.equal(
    (
      await editing.actions.runBusinessSetupAction(
        request({ type: "menuSave", id: itemId, draft: menuDraft("20.25") }),
      )
    ).ok,
    true,
  );
  assert.equal(editing.calls[0].args.p_item_id, itemId);
  assert.equal(editing.calls[0].args.p_price_minor, 2025);
  const profile = liveBusinessSnapshot(workspace).profile;
  const currencyChange = harness({ workspace });
  assert.equal(
    (
      await currencyChange.actions.runBusinessSetupAction(
        request({ type: "profile", profile: { ...profile, currency: "JPY" } }),
      )
    ).ok,
    false,
  );
  assert.deepEqual(currencyChange.calls, []);
});

test("per-table layout commands retain stable row IDs, actual numbers and individual capacities", async () => {
  const app = harness();
  const rows = [
    { id: tableIds[0], number: "7", seats: "2" },
    { id: tableIds[1], number: "21", seats: "6" },
  ];
  assert.equal(
    (await app.actions.runBusinessSetupAction(request({ type: "tables", rows }))).ok,
    true,
  );
  assert.equal(app.calls[0].name, "save_business_table_layout");
  assert.deepEqual(app.calls[0].args.p_tables, [
    { id: tableIds[0], number: 7, seats: 2 },
    { id: tableIds[1], number: 21, seats: 6 },
  ]);
  const invalid = harness();
  const rejected = await invalid.actions.runBusinessSetupAction(
    request({ type: "tables", rows: [rows[0], { ...rows[1], number: "7" }] }),
  );
  assert.equal(rejected.ok, false);
  assert.ok(rejected.fieldErrors["table-1-number"]);
  assert.deepEqual(invalid.calls, []);
});

test("unfinished progress saves drafts without creating menu records, tables or a successful live service", async () => {
  const app = harness();
  const draft = {
    menuDraft: menuDraft(""),
    menuEditingId: null,
    tableRows: [{ id: tableIds[0], number: "", seats: "" }],
  };
  const result = await app.actions.runBusinessSetupAction(
    request({ type: "progress", step: "menu", draft }),
  );
  assert.equal(result.ok, true);
  assert.deepEqual(result.snapshot.menu, []);
  assert.deepEqual(result.snapshot.tables, []);
  assert.equal(result.snapshot.completed, false);
  assert.equal(app.workspace.restaurant.orderingEnabled, false);
  assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].name, "save_business_onboarding_progress");
  assert.deepEqual(app.calls[0].args.p_draft, draft);
  assert.equal(app.calls[0].args.p_step, "menu");
});

test("validation and database failures preserve field errors and never report success from an uncertain reload", async () => {
  const invalid = harness();
  const profile = { ...liveBusinessSnapshot(invalid.workspace).profile, email: "broken" };
  const fieldFailure = await invalid.actions.runBusinessSetupAction(
    request({ type: "profile", profile }),
  );
  assert.equal(fieldFailure.ok, false);
  assert.ok(fieldFailure.fieldErrors.email);
  assert.deepEqual(invalid.calls, []);
  const database = harness({ error: { code: "40001", message: "SQL SECRET INTERNAL DETAIL" } });
  const failure = await database.actions.runBusinessSetupAction(request({ type: "complete" }));
  assert.equal(failure.ok, false);
  assert.match(failure.error, /changed.*Refresh/);
  assert.doesNotMatch(failure.error, /SQL SECRET/);
  assert.deepEqual(database.revalidated, []);
  const before = fixture();
  const uncertain = harness({ workspace: before, workspaces: [before, null] });
  const uncertainResult = await uncertain.actions.runBusinessSetupAction(
    request({ type: "complete" }),
  );
  assert.equal(uncertainResult.ok, false);
  assert.match(uncertainResult.error, /sent.*reload/);
  assert.deepEqual(uncertain.revalidated, []);
  const disconnected = harness({ throwRpc: true });
  const connectionFailure = await disconnected.actions.runBusinessSetupAction(
    request({ type: "complete" }),
  );
  assert.equal(connectionFailure.ok, false);
  assert.doesNotMatch(connectionFailure.error, /PRIVATE CONNECTION DETAIL/);
});
