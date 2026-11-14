import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  liveMemberFromRow,
  liveMemberRowSchema,
  liveMenuItemInputSchema,
  liveRestaurantRowSchema,
  liveTablesInputSchema,
  parseMenuPriceMinor,
  restaurantProfileSchema,
  workspaceErrorMessage,
  workspaceVersionSchema,
} from "./live/workspace-model.ts";

test("legacy workspace preferences are ignored when loading a member's role access", () => {
  const member = {
    restaurant_id: crypto.randomUUID(),
    user_id: crypto.randomUUID(),
    name: "Owner",
    email: "owner@example.com",
    role: "owner",
    responsibilities: ["kitchen", "floor", "cashier"],
    active: true,
  };
  const expected = liveMemberFromRow(liveMemberRowSchema.parse(member));
  for (const workspace_view of ["combined", "dedicated", "obsolete"]) {
    const mapped = liveMemberFromRow(liveMemberRowSchema.parse({ ...member, workspace_view }));
    assert.deepEqual(mapped, expected);
    assert.equal("workspaceView" in mapped, false);
  }
});

test("live menu money is precise integer paise and malformed or excessive prices are rejected", () => {
  for (const [value, expected] of [
    ["0.01", 1],
    ["19.99", 1999],
    ["397.50", 39750],
    ["100000", 10000000],
    ["1.1", 110],
  ])
    assert.equal(parseMenuPriceMinor(value), expected);
  for (const value of [
    "",
    "0",
    "-1",
    "1e3",
    "1,000",
    "0.001",
    "Infinity",
    "NaN",
    "100000.01",
    " 10 ",
    "1.",
    ".5",
  ])
    assert.equal(parseMenuPriceMinor(value), null, value);
  assert.equal(
    liveMenuItemInputSchema.safeParse({
      id: crypto.randomUUID(),
      name: " Coffee ",
      category: " Drinks ",
      price: "19.99",
    }).success,
    true,
  );
  assert.equal(
    liveMenuItemInputSchema.safeParse({
      id: "forged",
      name: "Coffee",
      category: "Drinks",
      price: "19.99",
    }).success,
    false,
  );
});

test("live setup validates profile and integer table counts without coalescing absent versions", () => {
  const profile = {
    name: " Café ",
    outlet: " Main ",
    phone: "+91 98765 43210",
    address: " 12 Main Street ",
  };
  assert.deepEqual(restaurantProfileSchema.parse(profile), {
    ...profile,
    name: "Café",
    outlet: "Main",
    address: "12 Main Street",
  });
  for (const patch of [
    { name: " " },
    { name: "a".repeat(81) },
    { phone: "1234" },
    { phone: "bad9876543210" },
    { address: " " },
  ])
    assert.equal(restaurantProfileSchema.safeParse({ ...profile, ...patch }).success, false);
  assert.deepEqual(liveTablesInputSchema.parse({ count: "100", seats: "30" }), {
    count: 100,
    seats: 30,
  });
  for (const patch of [
    { count: "0" },
    { count: "101" },
    { count: "1.5" },
    { count: "1e1" },
    { seats: "0" },
    { seats: "31" },
  ])
    assert.equal(
      liveTablesInputSchema.safeParse({ count: "5", seats: "4", ...patch }).success,
      false,
    );
  for (const badVersion of [undefined, null, "", "1.5", "-1", "9007199254740991"])
    assert.equal(workspaceVersionSchema.safeParse(badVersion).success, false);
  assert.equal(workspaceVersionSchema.parse("0"), 0);
});

test("saved setup cannot be mapped into an ordering-enabled live workspace", () => {
  const row = {
    id: crypto.randomUUID(),
    owner_user_id: crypto.randomUUID(),
    name: "Café",
    outlet: "Main",
    phone: "9876543210",
    address: "12 Main Street",
    version: 1,
    setup_completed_at: null,
    ordering_enabled: false,
  };
  assert.equal(liveRestaurantRowSchema.safeParse(row).success, true);
  assert.equal(
    liveRestaurantRowSchema.safeParse({ ...row, ordering_enabled: true }).success,
    false,
  );
  assert.match(workspaceErrorMessage("40001"), /changed.*Refresh/);
  assert.doesNotMatch(workspaceErrorMessage("UNKNOWN_DATABASE_SECRET"), /UNKNOWN_DATABASE_SECRET/);
});

test("migration exposes only bounded workspace RPCs, RLS reads and no client role or service writes", () => {
  const sql = readFileSync(
    new URL("../../../supabase/migrations/202611120001_live_workspaces.sql", import.meta.url),
    "utf8",
  );
  for (const table of [
    "restaurants",
    "restaurant_members",
    "restaurant_menu_items",
    "restaurant_tables",
  ]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
  }
  assert.doesNotMatch(
    sql,
    /grant\s+(?:all|insert|update|delete)[^;]+\bto\s+(?:anon|authenticated)/i,
  );
  assert.doesNotMatch(sql, /create\s+policy[^;]+\bfor\s+(?:all|insert|update|delete)\b/i);
  const definers = sql.match(/security definer/g) ?? [];
  const pinned = sql.match(/security definer set search_path = ''/g) ?? [];
  assert.equal(definers.length, pinned.length);
  assert.match(
    sql,
    /ordering_enabled boolean not null default false check \(ordering_enabled = false\)/,
  );
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /v_user\.email_confirmed_at is null/);
  assert.match(sql, /r\.owner_user_id = auth\.uid\(\)/);
  assert.match(sql, /v_workspace\.version <> p_expected_version/);
});
