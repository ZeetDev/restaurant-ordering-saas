import assert from "node:assert/strict";
import test from "node:test";

import { customerMenu } from "../data/static/customer-menu.ts";

import {
  customerMenuPriceMaximum,
  customerMenuResults,
  customerMenuSections,
  defaultCustomerMenuBrowse,
  limitCustomerMenuSections,
} from "./customer-menu-discovery.ts";

const menu = { ...customerMenu, items: customerMenu.items.slice(0, 4) };
const results = (patch = {}, data = menu) =>
  customerMenuResults(data, { ...defaultCustomerMenuBrowse, ...patch });
const ids = (items) => items.map(({ id }) => id);

test("menu search combines words across category, ingredients and dish text without exposing hidden dishes", () => {
  const data = {
    ...menu,
    items: [...menu.items, { ...menu.items[0], id: "hidden", visible: false }],
  };
  assert.deepEqual(ids(results({ query: "  plates MINT  " }, data)), ["paneer-tikka"]);
  assert.deepEqual(ids(results({ query: "cream chicken" })), ["butter-chicken"]);
  assert.equal(results({}, data).length, 4);
  assert.deepEqual(results({ query: "no matching ingredients" }), []);
});

test("multi-select choices combine within a filter and intersect with dietary, availability and price", () => {
  const data = {
    ...menu,
    items: menu.items.map((item) =>
      item.id === "paneer-tikka" ? { ...item, available: false } : item,
    ),
  };
  const filters = {
    categories: ["small-plates", "rice"],
    spices: ["Mild", "Medium"],
    dietary: "Vegetarian",
    price: [300, 400],
  };
  assert.deepEqual(ids(results(filters, data)), ["paneer-tikka", "vegetable-biryani"]);
  assert.deepEqual(ids(results({ ...filters, availableOnly: true }, data)), ["vegetable-biryani"]);
  assert.deepEqual(results({ categories: ["removed-category"] }, data), []);
});

test("price limits include both ends and use the starting dish price before optional extras", () => {
  const data = {
    ...menu,
    items: [
      { ...menu.items[0], basePrice: 100.5, price: 400 },
      { ...menu.items[1], price: 200.5 },
      { ...menu.items[2], price: 5000, visible: false },
    ],
  };
  assert.deepEqual(ids(results({ price: [100.5, 200.5] }, data)), [
    "paneer-tikka",
    "butter-chicken",
  ]);
  assert.equal(customerMenuPriceMaximum(data), 201);
  assert.equal(customerMenuPriceMaximum({ ...menu, items: [] }), 1);
});

test("sorting preserves the original menu and keeps equal-price dishes in menu order", () => {
  const data = { ...menu, items: menu.items.map((item) => ({ ...item, price: 300 })) };
  const before = structuredClone(data);
  assert.deepEqual(ids(results({ sort: "price-asc" }, data)), ids(data.items));
  assert.equal(results({ sort: "price-desc" })[0].id, "butter-chicken");
  assert.deepEqual(
    results({ sort: "name" }).map(({ name }) => name),
    menu.items.map(({ name }) => name).sort((a, b) => a.localeCompare(b)),
  );
  assert.deepEqual(data, before);
});

test("grouping includes every dish exactly once across overlapping or missing categories", () => {
  const data = {
    ...menu,
    items: [...menu.items, { ...menu.items[0], id: "uncategorized", categoryIds: ["retired"] }],
  };
  for (const group of ["category", "dietary", "none"]) {
    const sections = customerMenuSections(data, results({}, data), group);
    const groupedIds = ids(sections.flatMap(({ items }) => items));
    assert.deepEqual([...groupedIds].sort(), ids(data.items).sort());
    assert.equal(new Set(groupedIds).size, data.items.length);
  }
  assert.equal(customerMenuSections(data, data.items, "category").at(-1).heading, "More dishes");
});

test("loading more appends dishes in group order without duplicating or dropping results", () => {
  const sections = customerMenuSections(menu, results({ sort: "price-desc" }), "category");
  const first = limitCustomerMenuSections(sections, 2).flatMap(({ items }) => items);
  const all = limitCustomerMenuSections(sections, 24).flatMap(({ items }) => items);
  assert.deepEqual(ids(all.slice(0, 2)), ids(first));
  assert.equal(all.length, menu.items.length);
  assert.deepEqual(limitCustomerMenuSections(sections, 0), []);
});
