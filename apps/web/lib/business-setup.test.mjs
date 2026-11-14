import assert from "node:assert/strict";
import test from "node:test";

import {
  businessCountries,
  businessCurrencies,
  businessTypes,
} from "../data/static/business-locales.ts";
import { emptyBusinessMenuDetails } from "../data/static/business-setup.ts";

import {
  currencyDigits,
  formatBusinessMoney,
  parseBusinessPrice,
  validateBusinessLocale,
} from "./business-money.ts";
import {
  businessSetupCommandSchema,
  setupMenuDetailsSchema,
  validateBusinessMenu,
  validateBusinessProfile,
  validateBusinessTables,
} from "./business-setup.ts";
import { applyOwnerBusinessCommand, ownerBusinessSnapshot } from "./business-setup-preview.ts";
import { createOwnerSetup, ownerDestination, parseSavedOwnerSetup } from "./owner-onboarding.ts";
import { createOwnerSetupStore } from "./owner-setup-store.ts";
import { restaurantPreview } from "./restaurant-preview.ts";

const ownerId = "a1111111-1111-4111-8111-111111111111";
const itemId = "a2222222-2222-4222-8222-222222222222";
const tableIds = ["a3333333-3333-4333-8333-333333333333", "a4444444-4444-4444-8444-444444444444"];
const profile = {
  country: "GB",
  currency: "GBP",
  businessType: "cafe",
  name: "Morning Cup",
  outlet: "Market Square",
  ownerName: "Morgan Owner",
  email: "hello@example.com",
  phone: "+44 20 7946 0123",
  address: "7 Market Square, London",
};
const tableRows = () => [
  { id: tableIds[0], number: "7", seats: "2" },
  { id: tableIds[1], number: "21", seats: "6" },
];
const menuDraft = () => ({
  name: "Flat white",
  category: "Coffee",
  price: "3.50",
  details: {
    ...structuredClone(emptyBusinessMenuDetails),
    shortDescription: "Double espresso with silky steamed milk.",
    fullDescription: "Made to order. Ask the team about allergens.",
    dietaryLabel: "Vegetarian",
    spiceLabel: "Not specified",
    customerLabel: "House favourite",
    available: true,
    visible: false,
    allowInstructions: false,
    optionGroups: [
      {
        id: "cup-size",
        name: "Cup size",
        required: true,
        multiple: false,
        choices: [
          { id: "regular-cup", label: "Regular", price: "0" },
          { id: "large-cup", label: "Large", price: "1.25" },
        ],
      },
      {
        id: "extras",
        name: "Extras",
        required: false,
        multiple: true,
        choices: [{ id: "extra-shot", label: "Extra shot", price: "0.50" }],
      },
    ],
  },
});
function memoryStorage() {
  const values = new Map();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("business setup offers distinct countries, currencies and food-business types without location guesses", () => {
  assert.equal(businessCountries.length, 249);
  assert.equal(
    new Set(businessCountries.map((option) => option.value)).size,
    businessCountries.length,
  );
  assert.equal(
    new Set(businessCurrencies.map((option) => option.value)).size,
    businessCurrencies.length,
  );
  assert.ok(businessCountries.every((option) => /^[A-Z]{2}$/.test(option.value) && option.label));
  assert.ok(
    businessCurrencies.every(
      (option) => /^[A-Z]{3}$/.test(option.value) && option.label.includes(option.value),
    ),
  );
  for (const country of ["IN", "US", "GB", "JP", "KW", "AX"])
    assert.ok(businessCountries.some((option) => option.value === country));
  for (const type of [
    "restaurant",
    "cafe",
    "street-food",
    "food-truck",
    "bakery",
    "bar",
    "takeaway",
    "other",
  ])
    assert.ok(businessTypes.some((option) => option.value === type));
  assert.deepEqual(validateBusinessLocale("JP", "JPY"), {});
  assert.deepEqual(Object.keys(validateBusinessLocale("ZZ", "XYZ")), ["country", "currency"]);
});

test("menu money preserves currency precision and rejects numeric coercion or excess fractions", () => {
  for (const [value, currency, expected] of [
    ["19.99", "USD", 1999],
    ["125", "JPY", 125],
    ["1.234", "KWD", 1234],
    ["0.001", "KWD", 1],
    ["0.01", "INR", 1],
    ["100000", "USD", 10000000],
  ])
    assert.equal(parseBusinessPrice(value, currency), expected, `${value} ${currency}`);
  for (const value of [
    "",
    "0",
    "-1",
    "+1",
    "1e3",
    " 10",
    "10 ",
    "1,000",
    ".5",
    "1.",
    "NaN",
    "Infinity",
    "0.001",
    "100000.01",
  ])
    assert.equal(parseBusinessPrice(value, "USD"), null, value);
  assert.equal(parseBusinessPrice("1.0", "JPY"), null);
  assert.equal(parseBusinessPrice("1.2345", "KWD"), null);
  assert.equal(parseBusinessPrice("0", "USD", true), 0);
  assert.equal(parseBusinessPrice("1", "XYZ"), null);
  assert.throws(() => currencyDigits("XYZ"), RangeError);
  for (const option of businessCurrencies) {
    assert.equal(currencyDigits(option.value), option.digits);
    const minimum = option.digits ? `0.${"0".repeat(option.digits - 1)}1` : "1";
    assert.equal(parseBusinessPrice(minimum, option.value), 1, option.value);
    assert.equal(
      parseBusinessPrice(`1.${"0".repeat(option.digits)}1`, option.value),
      null,
      option.value,
    );
  }
  if (!businessCurrencies.some((option) => option.value === "CLF"))
    assert.equal(parseBusinessPrice("1.2345", "CLF"), null);
  assert.match(formatBusinessMoney(19.99, "USD"), /USD.*19\.99/);
  assert.match(formatBusinessMoney(125, "JPY"), /JPY.*125$/);
  assert.match(formatBusinessMoney(1.234, "KWD"), /KWD.*1\.234/);
});

test("business details validate global location, business type, owner and contact fields", () => {
  for (const type of businessTypes)
    assert.deepEqual(validateBusinessProfile({ ...profile, businessType: type.value }), {});
  for (const [field, value] of [
    ["country", "ZZ"],
    ["currency", "XYZ"],
    ["businessType", "hotel-room"],
    ["name", " "],
    ["outlet", " "],
    ["ownerName", " "],
    ["address", " "],
    ["email", "not-an-email"],
    ["phone", "letters"],
    ["phone", "+123"],
  ])
    assert.ok(validateBusinessProfile({ ...profile, [field]: value })[field], field);
});

test("advanced menu choices, photos and item rules validate before a saved item can be created", () => {
  const draft = menuDraft();
  assert.deepEqual(validateBusinessMenu(draft, "GBP"), {});
  assert.equal(setupMenuDetailsSchema.safeParse(draft.details).success, true);
  const badPrice = structuredClone(draft);
  badPrice.details.optionGroups[0].choices[1].price = "1.234";
  assert.ok(validateBusinessMenu(badPrice, "GBP")["group-0-choice-1-price"]);
  const duplicate = structuredClone(draft);
  duplicate.details.optionGroups[0].choices[1].label = " regular ";
  assert.ok(validateBusinessMenu(duplicate, "GBP")["group-0-choice-1-label"]);
  const reusedId = structuredClone(draft);
  reusedId.details.optionGroups[1].choices[0].id = "regular-cup";
  assert.ok(validateBusinessMenu(reusedId, "GBP")["group-1-choice-0-label"]);
  const emptyGroup = structuredClone(draft);
  emptyGroup.details.optionGroups[0].choices = [];
  assert.ok(validateBusinessMenu(emptyGroup, "GBP")["group-0-name"]);
  for (const image of [
    "https://example.com/remote.png",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "/images/../../secret.png",
  ])
    assert.equal(setupMenuDetailsSchema.safeParse({ ...draft.details, image }).success, false);
  assert.equal(
    setupMenuDetailsSchema.safeParse({ ...draft.details, fullDescription: "a".repeat(241) })
      .success,
    false,
  );
});

test("table setup keeps nonsequential numbers and individual capacities while rejecting collisions", () => {
  assert.deepEqual(validateBusinessTables(tableRows()), {});
  assert.ok(validateBusinessTables([{ ...tableRows()[0], number: "0" }])["table-0-number"]);
  assert.ok(validateBusinessTables([{ ...tableRows()[0], number: "-7" }])["table-0-number"]);
  assert.ok(validateBusinessTables([{ ...tableRows()[0], number: "10000" }])["table-0-number"]);
  for (const seats of ["0", "-1", "1.5", "101"])
    assert.ok(validateBusinessTables([{ ...tableRows()[0], seats }])["table-0-seats"]);
  assert.ok(
    validateBusinessTables([tableRows()[0], { ...tableRows()[1], number: "07" }])["table-1-number"],
  );
  assert.ok(
    validateBusinessTables([tableRows()[0], { ...tableRows()[1], id: tableIds[0] }])[
      "table-1-number"
    ],
  );
  assert.deepEqual(validateBusinessTables([]), {});
});

test("owner signup through saved menu editing, individual tables and completion survives reload in its own workspace", () => {
  const demoBefore = JSON.stringify(restaurantPreview.getSnapshot());
  const storage = memoryStorage();
  const store = createOwnerSetupStore();
  store.connect(storage);
  store.start(ownerId, "Morgan Owner", "morgan@example.com", { country: "GB", currency: "GBP" });
  assert.equal(store.getSnapshot().profile.country, "GB");
  assert.equal(store.getSnapshot().profile.currency, "GBP");
  assert.equal(ownerDestination(store.getSnapshot()), "/verify-email");
  assert.throws(
    () => applyOwnerBusinessCommand(store, { type: "profile", profile }, 0),
    /email-verification/,
  );
  store.dispatch({ type: "emailPreviewConfirmed" });
  let saved = applyOwnerBusinessCommand(
    store,
    { type: "profile", profile },
    store.getSnapshot().revision,
  );
  assert.equal(saved.step, "menu");
  saved = applyOwnerBusinessCommand(
    store,
    { type: "menuSave", id: itemId, draft: menuDraft() },
    saved.version,
  );
  assert.equal(saved.menu.length, 1);
  assert.equal(saved.menu[0].id, itemId);
  assert.equal(saved.menu[0].price, 3.5);
  assert.deepEqual(saved.menu[0].details, menuDraft().details);
  assert.throws(
    () =>
      applyOwnerBusinessCommand(
        store,
        { type: "profile", profile: { ...profile, currency: "JPY" } },
        saved.version,
      ),
    /currency/i,
  );
  const edit = { ...menuDraft(), name: "House flat white", price: "4.25" };
  saved = applyOwnerBusinessCommand(
    store,
    { type: "progress", step: "menu", draft: { menuDraft: edit, menuEditingId: itemId } },
    saved.version,
  );
  assert.equal(saved.menu[0].name, "Flat white");
  const reload = createOwnerSetupStore();
  reload.connect(storage);
  let resumed = ownerBusinessSnapshot(reload.getSnapshot());
  assert.equal(resumed.draft.menuEditingId, itemId);
  assert.equal(resumed.draft.menuDraft.price, "4.25");
  resumed = applyOwnerBusinessCommand(
    reload,
    { type: "menuSave", id: itemId, draft: resumed.draft.menuDraft },
    resumed.version,
  );
  assert.equal(resumed.menu.length, 1);
  assert.equal(resumed.menu[0].id, itemId);
  assert.equal(resumed.menu[0].name, "House flat white");
  assert.equal(resumed.menu[0].price, 4.25);
  resumed = applyOwnerBusinessCommand(
    reload,
    { type: "tables", rows: tableRows() },
    resumed.version,
  );
  assert.deepEqual(resumed.tables, [
    { id: tableIds[0], number: 7, seats: 2 },
    { id: tableIds[1], number: 21, seats: 6 },
  ]);
  resumed = applyOwnerBusinessCommand(reload, { type: "complete" }, resumed.version);
  assert.equal(resumed.completed, true);
  assert.equal(ownerDestination(reload.getSnapshot()), "/workspace");
  assert.equal(reload.getSnapshot().staff.length, 1);
  assert.ok(
    !("orders" in reload.getSnapshot()) &&
      !("payments" in reload.getSnapshot()) &&
      !("password" in reload.getSnapshot()),
  );
  assert.equal(JSON.stringify(restaurantPreview.getSnapshot()), demoBefore);
  assert.ok(!JSON.stringify(reload.getSnapshot()).includes("Spice Garden"));
  store.refresh();
  assert.deepEqual(ownerBusinessSnapshot(store.getSnapshot()), resumed);
});

test("saving unfinished setup progress does not add a menu item or replace the saved table layout", () => {
  const store = createOwnerSetupStore();
  store.connect(memoryStorage());
  store.start(ownerId, "Morgan Owner", "morgan@example.com", { country: "GB", currency: "GBP" });
  store.dispatch({ type: "emailPreviewConfirmed" });
  let saved = applyOwnerBusinessCommand(
    store,
    { type: "profile", profile },
    store.getSnapshot().revision,
  );
  const draft = { ...menuDraft(), name: "Unfinished item", price: "" };
  const rows = [{ id: tableIds[0], number: "", seats: "" }];
  saved = applyOwnerBusinessCommand(
    store,
    { type: "progress", step: "menu", draft: { menuDraft: draft, tableRows: rows } },
    saved.version,
  );
  assert.deepEqual(saved.menu, []);
  assert.deepEqual(saved.tables, []);
  assert.equal(saved.draft.menuDraft.name, "Unfinished item");
  assert.equal(saved.draft.tableRows[0].number, "");
  assert.equal(
    businessSetupCommandSchema.safeParse({
      type: "menuSave",
      id: itemId,
      draft,
      restaurantId: "forged",
    }).success,
    false,
  );
});

test("legacy owner setup expands into the new steps without losing identity, prices, capacities or drafts", () => {
  const legacy = structuredClone(createOwnerSetup(ownerId, "Legacy Owner", "legacy@example.com"));
  legacy.emailStep = "preview-confirmed";
  legacy.profile = {
    name: "Old Café",
    outlet: "First Outlet",
    phone: "+91 9876543210",
    address: "Old Market",
  };
  legacy.menu = [{ id: itemId, name: "Tea", category: "Drinks", price: 12.5 }];
  legacy.menuDraft = { name: "Unfinished soup", category: "Soup", price: "" };
  legacy.tables = [
    { number: 7, seats: 2 },
    { number: 21, seats: 6 },
  ];
  legacy.step = "team";
  legacy.revision = 19;
  delete legacy.tableRowsDraft;
  delete legacy.menuEditingId;
  const parsed = parseSavedOwnerSetup(legacy);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.id, legacy.id);
  assert.equal(parsed.data.revision, 19);
  assert.deepEqual(parsed.data.owner, legacy.owner);
  assert.deepEqual(parsed.data.staff, legacy.staff);
  assert.equal(parsed.data.step, "review");
  assert.equal(parsed.data.profile.country, "IN");
  assert.equal(parsed.data.profile.currency, "INR");
  assert.equal(parsed.data.profile.ownerName, "Legacy Owner");
  assert.equal(parsed.data.profile.email, "legacy@example.com");
  assert.equal(parsed.data.menu[0].price, 12.5);
  assert.equal(parsed.data.menu[0].id, itemId);
  assert.equal(parsed.data.menuDraft.name, "Unfinished soup");
  assert.deepEqual(
    parsed.data.tables.map(({ number, seats }) => ({ number, seats })),
    legacy.tables,
  );
  assert.equal(parsed.data.tableRowsDraft[1].number, "21");
});

test("a rejected multi-step preview save never persists partial profile, menu or table changes", () => {
  const storage = memoryStorage();
  const store = createOwnerSetupStore();
  store.connect(storage);
  store.start(ownerId, "Morgan Owner", "morgan@example.com", { country: "GB", currency: "GBP" });
  store.dispatch({ type: "emailPreviewConfirmed" });
  const before = store.getSnapshot();
  const persisted = storage.getItem("preview:owner-onboarding:v1");
  assert.throws(
    () => applyOwnerBusinessCommand(store, { type: "tables", rows: tableRows() }, before.revision),
    /business/,
  );
  assert.equal(store.getSnapshot(), before);
  assert.equal(storage.getItem("preview:owner-onboarding:v1"), persisted);
  assert.throws(
    () =>
      applyOwnerBusinessCommand(
        store,
        {
          type: "progress",
          step: "restaurant",
          draft: { profile, menuDraft: menuDraft(), menuEditingId: itemId },
        },
        before.revision,
      ),
    /menu item|saved item/i,
  );
  assert.equal(store.getSnapshot(), before);
  assert.equal(storage.getItem("preview:owner-onboarding:v1"), persisted);
});
