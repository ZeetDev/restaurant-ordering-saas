import assert from "node:assert/strict";
import { test } from "node:test";

import { kitchenMenuPreview } from "../data/static/kitchen-menu.ts";
import { kitchenQueuePreview } from "../data/static/kitchen-queue.ts";

import {
  changeKitchenAvailability,
  filterKitchenMenu,
  kitchenMenuActivity,
} from "./kitchen-menu.ts";

test("sample menu totals match the catalog and filtering composes search/category/status", () => {
  const { items } = kitchenMenuPreview;
  assert.equal(items.length, 27);
  assert.equal(items.filter((item) => item.available).length, 24);
  assert.equal(new Set(items.map((item) => item.category)).size, 4);
  assert.deepEqual(
    filterKitchenMenu(items, "soups", "  CORN  ", true).map((item) => item.id),
    ["sweet-corn-soup"],
  );
  assert.equal(filterKitchenMenu(items, "pizza", "coffee", false).length, 0);
});

test("availability changes are immutable and leave existing kitchen tickets untouched", () => {
  const originalMenu = structuredClone(kitchenMenuPreview);
  const originalTickets = structuredClone(kitchenQueuePreview);
  const changed = changeKitchenAvailability(kitchenMenuPreview, ["paneer-pizza"], true);
  assert.equal(changed.items.find((item) => item.id === "paneer-pizza").available, true);
  assert.equal(changed.changes[0].name, "Paneer Pizza");
  assert.equal(changed.changes[0].when, "Just now");
  assert.deepEqual(kitchenMenuPreview, originalMenu);
  assert.deepEqual(kitchenQueuePreview, originalTickets);
  assert.ok(
    kitchenQueuePreview.some((ticket) => ticket.items.some((item) => item.name === "Paneer Pizza")),
  );
});

test("bulk changes affect exactly their category and no-ops do not create activity", () => {
  const ids = kitchenMenuPreview.items
    .filter((item) => item.category === "soups")
    .map((item) => item.id);
  const changed = changeKitchenAvailability(kitchenMenuPreview, ids, false);
  assert.ok(
    changed.items.filter((item) => item.category === "soups").every((item) => !item.available),
  );
  assert.deepEqual(
    changed.items.filter((item) => item.category !== "soups"),
    kitchenMenuPreview.items.filter((item) => item.category !== "soups"),
  );
  assert.equal(changeKitchenAvailability(changed, ids, false), changed);
  assert.equal(changeKitchenAvailability(changed, ["unknown"], true), changed);
  assert.equal(changed.sequence, 1);
});

test("menu activity uses resource IDs and new revisions only for changed availability", () => {
  const baseline = new Map(
    kitchenMenuActivity(kitchenMenuPreview.items).map((event) => [event.id, event]),
  );
  const off = changeKitchenAvailability(kitchenMenuPreview, ["manchow-soup"], false);
  const on = changeKitchenAvailability(off, ["manchow-soup"], true);
  assert.equal(
    kitchenMenuActivity(off.items).find((event) => event.id === "menu:manchow-soup").revision,
    "2",
  );
  const restored = kitchenMenuActivity(on.items).find((event) => event.id === "menu:manchow-soup");
  assert.equal(restored.revision, "3");
  assert.ok(restored.groups.includes("availability:available"));
  assert.ok(restored.groups.includes("category:soups"));
  for (const event of kitchenMenuActivity(on.items.reverse())) {
    if (event.id !== restored.id) assert.deepEqual(event, baseline.get(event.id));
  }
});
