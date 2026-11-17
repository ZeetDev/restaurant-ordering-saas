import assert from "node:assert/strict";
import test from "node:test";

import QRCode from "qrcode";

import { adminImportTemplate, adminOptionSeed } from "../data/static/admin-setup.ts";
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import { adminDraftForItem } from "./admin-menu.ts";
import { optionSelection, parseMenuCsv, tableQrPath, validateOptionGroups } from "./admin-setup.ts";
import { previewCustomerMenu } from "./restaurant-kitchen.ts";
import { createRestaurantPreviewStore } from "./restaurant-preview.ts";
import { applyPreviewCommand as apply } from "./restaurant-preview-model.ts";

const groups = () => structuredClone(adminOptionSeed["paneer-tikka"].groups);
const importRows = (state) =>
  parseMenuCsv(adminImportTemplate, state.menu.items).map((row, index) => ({
    draft: { ...row.draft, id: row.draft.id || `IMPORT-${index}` },
    expectedRevision: row.expectedRevision,
    expectedDraftRevision: 0,
  }));

test("option rules reject impossible limits, duplicate names/ids, invalid prices and defaults", () => {
  assert.doesNotThrow(() => validateOptionGroups(groups()));
  for (const patch of [
    { min: -1 },
    { max: 0 },
    { max: 9 },
    { min: 3, max: 1 },
    { name: "" },
    { min: NaN },
  ])
    assert.throws(() => validateOptionGroups([{ ...groups()[0], ...patch }]));
  for (const price of [-1, NaN, Infinity, 1.5, 100001]) {
    const bad = groups();
    bad[0].options[0].price = price;
    assert.throws(() => validateOptionGroups(bad));
  }
  const duplicate = groups();
  duplicate[0].options[1].name = duplicate[0].options[0].name;
  assert.throws(() => validateOptionGroups(duplicate), /unique/);
  const defaults = groups();
  defaults[0].options[1].default = true;
  assert.throws(() => validateOptionGroups(defaults), /Default/);
  assert.doesNotThrow(() => validateOptionGroups([]));
});

test("selection preview enforces required/optional limits and calculates extras once", () => {
  assert.equal(optionSelection(groups(), {}).errors.length, 1);
  const selected = optionSelection(groups(), {
    size: ["large", "large"],
    extras: ["cheese", "chutney"],
  });
  assert.equal(selected.price, 110);
  assert.deepEqual(selected.errors, []);
  assert.equal(optionSelection(groups(), { size: ["regular", "large"] }).errors.length, 1);
  assert.equal(optionSelection(groups(), { size: ["invented"] }).errors.length, 1);
});

test("option save is revision protected, independent of published prices and existing orders", () => {
  const state = restaurantPreviewSeed();
  const nextGroups = groups();
  nextGroups[0].name = "Portion";
  const command = {
    type: "adminOptions",
    itemId: "paneer-tikka",
    groups: nextGroups,
    expectedRevision: 1,
  };
  const next = apply(state, command);
  assert.equal(next.optionGroups["paneer-tikka"].revision, 2);
  assert.equal(state.optionGroups["paneer-tikka"].groups[0].name, "Size");
  assert.deepEqual(next.orders, state.orders);
  assert.deepEqual(next.menu, state.menu);
  assert.throws(() => apply(next, command), /changed/);
  assert.throws(() => apply(state, { ...command, itemId: "missing" }), /published/);
});

test("CSV reads BOM, quoted commas, escaped quotes and multiline descriptions", () => {
  const text =
    '\uFEFFcategory,name,price,description,food_type,available,image\r\ndrinks,"House, special",120,"Fresh ""lime""\nwith mint",Vegetarian,true,\r\n';
  const [row] = parseMenuCsv(text, []);
  assert.equal(row.draft.name, "House, special");
  assert.equal(row.draft.shortDescription, 'Fresh "lime"\nwith mint');
  assert.deepEqual(row.issues, []);
  assert.throws(() => parseMenuCsv("name,price\nA,1", []), /template/);
  assert.throws(
    () => parseMenuCsv('category,name,price,description,food_type,available,image\n"oops', []),
    /unclosed/,
  );
  assert.throws(() => parseMenuCsv("a".repeat(5 * 1024 * 1024 + 1), []), /5 MB/);
});

test("CSV flags invalid required fields and preserves optional image filenames", () => {
  const [row] = parseMenuCsv(
    "category,name,price,description,food_type,available,image\nunknown,Test,abc,Note,Fish,yes,missing.png",
    [],
  );
  assert.ok(row.issues.length >= 4);
  assert.equal(row.imageFilename, "missing.png");
  assert.equal(row.draft.image, "");
  assert.throws(
    () =>
      parseMenuCsv(
        "category,name,price,description,food_type,available,image\n" +
          "drinks,Test,100,,Vegetarian,true,\n".repeat(201),
        [],
      ),
    /200/,
  );
});

test("CSV matches existing names explicitly and keeps the expected catalog/draft revision", () => {
  const state = restaurantPreviewSeed();
  const item = state.menu.items[0];
  const csv = `category,name,price,description,food_type,available,image\nsmall-plates,${item.name},399,Updated,Vegetarian,true,`;
  const [row] = parseMenuCsv(csv, state.menu.items, { [item.id]: { revision: 4 } });
  assert.equal(row.update, true);
  assert.equal(row.draft.id, item.id);
  assert.equal(row.expectedRevision, item.revision);
  assert.equal(row.expectedDraftRevision, 4);
});

test("import is atomic, idempotent against repeated targets and preserves accepted orders", () => {
  const state = restaurantPreviewSeed();
  const rows = importRows(state);
  const next = apply(state, { type: "adminImport", rows });
  assert.equal(next.menu.items.length, state.menu.items.length + 2);
  assert.equal(
    previewCustomerMenu(next).items.find((item) => item.id === rows[0].draft.id).price,
    320,
  );
  assert.deepEqual(next.orders, state.orders);
  assert.deepEqual(next.tables, state.tables);
  assert.throws(() => apply(next, { type: "adminImport", rows }), /changed/);
  assert.throws(
    () =>
      apply(state, {
        type: "adminImport",
        rows: [rows[0], { ...rows[1], draft: { ...rows[1].draft, price: "bad" } }],
      }),
    /price/,
  );
  assert.equal(state.menu.items.length, restaurantPreviewSeed().menu.items.length);
  assert.throws(() => apply(state, { type: "adminImport", rows: [rows[0], rows[0]] }), /Duplicate/);
});

test("import cannot erase a saved draft or overwrite a newer Kitchen revision", () => {
  const state = restaurantPreviewSeed();
  const item = state.menu.items[0];
  const draft = adminDraftForItem(item);
  const saved = apply(state, {
    type: "adminMenuSave",
    draft,
    publish: false,
    expectedRevision: item.revision,
    expectedDraftRevision: 0,
  });
  const rows = [{ draft, expectedRevision: item.revision, expectedDraftRevision: 1 }];
  assert.throws(() => apply(saved, { type: "adminImport", rows }), /saved drafts/);
  const changed = apply(state, { type: "availability", ids: [item.id], available: false });
  assert.throws(
    () => apply(changed, { type: "adminImport", rows: [{ ...rows[0], expectedDraftRevision: 0 }] }),
    /changed/,
  );
});

test("table setup preserves visits, guests, bill handoff, notes and order snapshots", () => {
  const state = restaurantPreviewSeed();
  const table = state.tables.find((entry) => entry.number === 4);
  const next = apply(state, {
    type: "adminTable",
    number: 4,
    seats: 6,
    area: "Window",
    expectedRevision: 0,
    create: false,
  });
  assert.deepEqual(
    next.tables.find((entry) => entry.number === 4),
    { ...table, seats: 6, area: "Window", setupRevision: 1 },
  );
  assert.deepEqual(next.orders, state.orders);
  assert.deepEqual(next.cashier, state.cashier);
  assert.throws(
    () =>
      apply(next, {
        type: "adminTable",
        number: 4,
        seats: 4,
        area: "Indoor",
        expectedRevision: 0,
        create: false,
      }),
    /changed/,
  );
});

test("explicitly re-reviewed import rows can keep corrections against a new catalog revision", () => {
  const state = restaurantPreviewSeed();
  const item = state.menu.items[0];
  const corrected = {
    ...adminDraftForItem(item),
    shortDescription: "Manually corrected row",
    price: "390",
  };
  const changed = apply(state, { type: "availability", ids: [item.id], available: false });
  assert.throws(
    () =>
      apply(changed, {
        type: "adminImport",
        rows: [{ draft: corrected, expectedRevision: item.revision, expectedDraftRevision: 0 }],
      }),
    /changed/,
  );
  const latest = changed.menu.items.find((entry) => entry.id === item.id);
  const next = apply(changed, {
    type: "adminImport",
    rows: [{ draft: corrected, expectedRevision: latest.revision, expectedDraftRevision: 0 }],
  });
  assert.equal(
    next.menu.items.find((entry) => entry.id === item.id).detail.description,
    "Manually corrected row",
  );
  assert.equal(next.menu.items.find((entry) => entry.id === item.id).price, 390);
  assert.deepEqual(next.orders, state.orders);
});

test("table creation rejects collisions, invalid values and seating below active guest count", () => {
  const state = restaurantPreviewSeed();
  const command = {
    type: "adminTable",
    number: 50,
    seats: 4,
    area: "Outdoor",
    expectedRevision: 0,
    create: true,
  };
  const next = apply(state, command);
  const table = next.tables.find((entry) => entry.number === 50);
  assert.equal(table.visitId, null);
  assert.equal(table.guests, 0);
  assert.equal(table.bill, "open");
  assert.throws(() => apply(next, command));
  for (const patch of [{ number: 0 }, { number: 1000 }, { seats: 0 }, { seats: NaN }, { area: "" }])
    assert.throws(() => apply(state, { ...command, ...patch }));
  assert.throws(() => apply(state, { ...command, number: 4, seats: 1, create: false }), /guests/);
});

test("table QR identity is stable across visits and encodes only restaurant and table", async () => {
  const path = tableQrPath(7);
  assert.equal(path, "/qr-preview/spice-garden/7");
  assert.equal(new URL(path, "http://localhost:3000").search, "");
  assert.notEqual(tableQrPath(6), path);
  assert.throws(() => tableQrPath(NaN));
  const qr = await QRCode.toDataURL(new URL(path, "http://localhost:3000").href, { margin: 4 });
  assert.ok(qr.startsWith("data:image/png;base64,"));
});

test("options, imports and table setup survive shared journal replay", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const a = createRestaurantPreviewStore();
  a.connect(storage);
  a.dispatch({ type: "adminOptions", itemId: "paneer-tikka", groups: [], expectedRevision: 1 });
  a.dispatch({ type: "adminImport", rows: importRows(a.getSnapshot()) });
  a.dispatch({
    type: "adminTable",
    number: 50,
    seats: 4,
    area: "Outdoor",
    create: true,
    expectedRevision: 0,
  });
  const b = createRestaurantPreviewStore();
  b.connect(storage);
  assert.deepEqual(b.getSnapshot(), a.getSnapshot());
});
