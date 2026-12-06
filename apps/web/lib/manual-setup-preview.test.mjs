import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { businessCountries } from "../data/static/business-locales.ts";
import { emptyBusinessMenuDraft } from "../data/static/business-setup.ts";
import { guestServiceDefaults } from "../data/static/guest-services.ts";
import { manualSetupSteps, quickAddMenuExample } from "../data/static/manual-setup.ts";
import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";
import { reviewedBranding } from "../data/static/onboarding-test-fixtures.mjs";

import {
  businessMenuDraftSchema,
  setupMenuDetailsSchema,
  validateBusinessMenu,
  validateBusinessTables,
} from "./business-setup.ts";
import {
  describeServiceRequest,
  guestServiceIconPickerValue,
  guestServiceSchema,
  serviceNoteLimit,
} from "./guest-services.ts";
import {
  completeManualOnboarding,
  detailsDraftKey,
  freshManualSetup,
  hasSetupMenuDraft,
  importSetupMenu,
  manualDraftKey,
  manualOnboardingDestination,
  manualSetupSchema,
  previewBill,
  readBusinessDetailsDraft,
  readManualSetupDraft,
  saveSetupMenuItem,
  setupLocation,
  setupReadiness,
  setupSignature,
  setupStepErrors,
  timezoneForCountry,
  validateBilling,
  validateService,
  validateSetupTeam,
  writeBusinessDetailsDraft,
  writeManualSetupDraft,
} from "./manual-setup-preview.ts";

const details = {
  ...emptyOnboardingBusinessDetails,
  name: "Market Café",
  country: "GB",
  currency: "GBP",
  businessType: "cafe",
  address: "7 Market Street",
  phone: "+44 2079460958",
  branding: reviewedBranding,
};

test("every supported country has an automatic timezone and browser aliases match", () => {
  const canonical = (zone) =>
    new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  assert.equal(timezoneForCountry("IN", "Europe/London"), canonical("Asia/Kolkata"));
  assert.equal(timezoneForCountry("GB"), "Europe/London");
  assert.equal(timezoneForCountry("US", "America/Los_Angeles"), "America/Los_Angeles");
  assert.equal(timezoneForCountry("US", "Asia/Kolkata"), "America/New_York");
  assert.equal(timezoneForCountry("IN", "Asia/Calcutta"), canonical("Asia/Kolkata"));
  assert.equal(timezoneForCountry("", "Asia/Kolkata"), "");
  assert.equal(timezoneForCountry("XX"), "");
  for (const { value } of businessCountries) assert.ok(timezoneForCountry(value), value);
});

test("country changes persist timezone without losing service work or a saved timezone alias", () => {
  writeBusinessDetailsDraft({ ...details, country: "GB" });
  const initial = freshManualSetup();
  initial.service.timezone = "Europe/London";
  initial.service.days[0].from = "11:00";
  writeManualSetupDraft(initial);
  writeBusinessDetailsDraft({ ...details, country: "IN", currency: "INR" });
  assert.equal(readManualSetupDraft().value.service.timezone, timezoneForCountry("IN"));
  assert.equal(readManualSetupDraft().value.service.days[0].from, "11:00");
  writeManualSetupDraft({
    ...readManualSetupDraft().value,
    service: { ...initial.service, timezone: "Asia/Kolkata" },
  });
  writeBusinessDetailsDraft({ ...details, country: "IN", currency: "USD", name: "Updated" });
  assert.equal(readManualSetupDraft().value.service.timezone, "Asia/Kolkata");
  writeBusinessDetailsDraft({ ...details, country: "" });
  assert.equal(readManualSetupDraft().value.service.timezone, "");
});

test("older drafts recover a missing or mismatched timezone without losing their hours", () => {
  writeBusinessDetailsDraft(details);
  const initial = freshManualSetup();
  initial.service.days[0].from = "11:00";
  const { timezone, ...legacyService } = initial.service;
  assert.equal(timezone, "");
  const legacy = manualSetupSchema.parse({ ...initial, service: legacyService });
  for (const savedTimezone of [legacy.service.timezone, "invalid/zone", "Asia/Kolkata"]) {
    writeManualSetupDraft({ ...legacy, service: { ...legacy.service, timezone: savedTimezone } });
    const { value } = readManualSetupDraft();
    assert.equal(value.service.timezone, "Europe/London");
    assert.equal(value.service.days[0].from, "11:00");
  }
});
const draft = businessMenuDraftSchema.parse({
  ...emptyBusinessMenuDraft,
  name: "Tea",
  category: "Drinks",
  price: "3.50",
});
function configured() {
  const state = ["Tea", "Coffee", "Lemonade"].reduce(
    (value, name) => saveSetupMenuItem(value, { ...draft, name }, "GBP", crypto.randomUUID()).value,
    freshManualSetup(),
  );
  state.tables = ["7", "8"].map((number) => ({ id: crypto.randomUUID(), number, seats: "4" }));
  state.guestServices = guestServiceDefaults(["staff", "water"]);
  state.service.timezone = "Europe/London";
  state.billing.taxMode = "none";
  state.reviewed = ["services", "service", "billing", "team"];
  return state;
}

test("optional menu tags validate and earlier item details restore without losing labels or photos", () => {
  const old = {
    ...emptyBusinessMenuDraft.details,
    dietaryLabel: "Vegan",
    customerLabel: "House favourite",
    image: "/images/menu/tea.webp",
  };
  delete old.tags;
  delete old.galleryImages;
  const restored = setupMenuDetailsSchema.parse(old);
  assert.deepEqual(restored.tags, []);
  assert.deepEqual(restored.galleryImages, []);
  assert.equal(restored.customerLabel, old.customerLabel);
  assert.equal(restored.image, old.image);
  assert.equal(restored.dietaryLabel, "Vegan");
  assert.equal(emptyBusinessMenuDraft.details.dietaryLabel, "Not specified");
  for (const tags of [
    ["Special", "special"],
    [""],
    ["x".repeat(31)],
    Array.from({ length: 9 }, (_, i) => `Tag ${i}`),
  ]) {
    assert.ok(validateBusinessMenu({ ...draft, details: { ...draft.details, tags } }, "GBP").tags);
  }
});

test("mixed photo and text menu items save, edit and restore with their tags", () => {
  const galleryImages = ["/images/menu/tea-side.webp", "/images/menu/tea-detail.webp"];
  let value = freshManualSetup();
  const first = saveSetupMenuItem(
    value,
    {
      ...draft,
      details: {
        ...draft.details,
        image: "/images/menu/tea.webp",
        galleryImages,
        tags: ["Bestseller", "House blend"],
      },
    },
    "GBP",
    crypto.randomUUID(),
  );
  assert.deepEqual(first.errors, {});
  value = first.value;
  const second = saveSetupMenuItem(
    value,
    { ...draft, name: "Coffee", details: { ...draft.details, image: "", tags: [] } },
    "GBP",
    crypto.randomUUID(),
  );
  assert.deepEqual(second.errors, {});
  value = manualSetupSchema.parse(JSON.parse(JSON.stringify(second.value)));
  assert.equal(value.menu.length, 2);
  assert.equal(value.menu[1].details.image, "");
  assert.deepEqual(value.menu[0].details.galleryImages, galleryImages);
  assert.deepEqual(value.menu[0].details.tags, ["Bestseller", "House blend"]);
  value.editingId = value.menu[0].id;
  const edited = saveSetupMenuItem(
    value,
    { ...draft, details: { ...value.menu[0].details, tags: ["Seasonal"] } },
    "GBP",
    crypto.randomUUID(),
  );
  assert.deepEqual(edited.errors, {});
  assert.equal(edited.value.menu.length, 2);
  assert.deepEqual(edited.value.menu[0].details.tags, ["Seasonal"]);
  assert.deepEqual(edited.value.menu[0].details.galleryImages, galleryImages);
  assert.deepEqual(edited.value.menuDraft.details.tags, []);
});

test("menu photos stay within the item photo storage limit", () => {
  const image = `data:image/webp;base64,${"A".repeat(400000)}`;
  for (const galleryImages of [Array(4).fill("/images/menu/tea.webp"), [""], [image]]) {
    assert.ok(
      validateBusinessMenu({ ...draft, details: { ...draft.details, image, galleryImages } }, "GBP")
        .galleryImages,
    );
  }
});

test("manual setup begins empty and never inherits restaurant operations or live readiness", () => {
  const state = freshManualSetup();
  assert.equal(state.menu.length, 0);
  assert.equal(state.tables.length, 0);
  assert.equal(state.team.length, 0);
  assert.equal(state.service.timezone, "");
  assert.equal(state.billing.taxMode, "");
  assert.equal(setupReadiness(state, details).ready, false);
  assert.deepEqual(
    manualSetupSteps.map((entry) => entry.id),
    ["menu", "tables", "services", "service", "billing", "team"],
  );
  assert.equal(setupLocation("paid"), "setup");
  assert.equal(setupLocation("menu"), "menu");
});
test("onboarding completion migrates old drafts and only opens the panel after required steps", () => {
  const state = configured();
  const { onboardingCompleted, ...oldDraft } = state;
  const migrated = manualSetupSchema.parse({
    ...oldDraft,
    step: "test",
    reviewed: [...oldDraft.reviewed, "test"],
  });
  assert.equal(migrated.onboardingCompleted, false);
  assert.equal(migrated.step, "team");
  assert.deepEqual(migrated.reviewed, oldDraft.reviewed);
  assert.equal(
    manualOnboardingDestination(state, { ...details, name: "" }),
    "/onboarding?step=restaurant",
  );
  assert.equal(
    manualOnboardingDestination(state, { ...details, phone: "" }),
    "/onboarding?step=contact",
  );
  assert.equal(completeManualOnboarding({ ...state, reviewed: [] }, details).ok, false);
  assert.deepEqual(
    completeManualOnboarding(state, {
      ...details,
      branding: { ...reviewedBranding, iconLogo: null },
    }),
    { ok: false, value: state, destination: "/onboarding?step=branding" },
  );
  const result = completeManualOnboarding(state, details);
  assert.equal(result.ok, true);
  assert.equal(result.destination, "/admin");
  assert.equal(result.value.onboardingCompleted, true);
  assert.equal(state.onboardingCompleted, false);
  assert.equal(manualOnboardingDestination(result.value, details), "/admin");
});
test("menu save supports currency precision, edits in place and rejects duplicates without mutation", () => {
  let state = freshManualSetup();
  const id = crypto.randomUUID();
  state = saveSetupMenuItem(state, draft, "GBP", id).value;
  assert.equal(state.menu[0].price, 3.5);
  const duplicate = saveSetupMenuItem(
    state,
    { ...draft, name: " tea " },
    "GBP",
    crypto.randomUUID(),
  );
  assert.ok(duplicate.errors.name);
  assert.equal(duplicate.value, state);
  const invalid = saveSetupMenuItem(
    state,
    { ...draft, price: "3.001" },
    "GBP",
    crypto.randomUUID(),
  );
  assert.ok(invalid.errors.price);
  assert.equal(invalid.value.menu.length, 1);
  state.editingId = id;
  state = saveSetupMenuItem(state, { ...draft, price: "4.00" }, "GBP", crypto.randomUUID()).value;
  assert.equal(state.menu.length, 1);
  assert.equal(state.menu[0].id, id);
  assert.equal(state.menu[0].price, 4);
  assert.equal(state.editingId, null);
  assert.equal(state.menuDraft.name, "");
});

test("Quick add creates editable items from the example and preserves a manual edit in progress", () => {
  const saved = saveSetupMenuItem(freshManualSetup(), draft, "GBP", crypto.randomUUID()).value;
  const current = { ...saved, editingId: saved.menu[0].id, menuDraft: draft };
  const imported = importSetupMenu(current, JSON.stringify(quickAddMenuExample), "GBP");
  assert.equal(imported.ok, true);
  assert.equal(imported.count, 2);
  assert.deepEqual(
    imported.value.menu.map(({ name, price }) => [name, price]),
    [
      ["Tea", 3.5],
      ["Falafel wrap", 8],
      ["Mint lemonade", 4],
    ],
  );
  assert.equal(imported.value.menu[1].details.optionGroups[0].choices[0].label, "Extra hummus");
  assert.equal(imported.value.menu[2].details.visible, true);
  assert.equal(imported.value.editingId, current.editingId);
  assert.equal(imported.value.menuDraft, current.menuDraft);
  assert.equal(current.menu.length, 1);
  assert.deepEqual(
    manualSetupSchema.parse(JSON.parse(JSON.stringify(imported.value))),
    imported.value,
  );
});

test("Quick add derives variant prices and validates conditional choices with the editor rules", () => {
  const item = {
    name: "Coffee",
    category: "Drinks",
    details: {
      visible: false,
      tags: ["Seasonal"],
      image: "/images/menu/tea.webp",
      optionGroups: [
        {
          id: "size",
          name: "Size",
          required: true,
          multiple: false,
          priceMode: "replace",
          choices: [
            { id: "small", label: "Small", price: "2.25" },
            { id: "large", label: "Large", price: "3.75" },
          ],
        },
        {
          id: "extras",
          name: "Extras",
          required: false,
          multiple: true,
          choices: [{ id: "shot", label: "Extra shot", price: "0.50" }],
          visibility: {
            match: "all",
            conditions: [{ groupId: "size", choiceId: "large", operator: "selected" }],
          },
        },
      ],
    },
  };
  const value = freshManualSetup();
  const imported = importSetupMenu(value, JSON.stringify({ items: [item] }), "GBP");
  assert.equal(imported.ok, true);
  assert.equal(imported.value.menu[0].price, 2.25);
  assert.equal(imported.value.menu[0].details.visible, false);
  assert.deepEqual(imported.value.menu[0].details.optionGroups, item.details.optionGroups);
  item.details.optionGroups.reverse();
  assert.match(
    importSetupMenu(value, JSON.stringify({ items: [item] }), "GBP").errors[0],
    /Item 1 .*earlier group/,
  );
});

test("Quick add rejects invalid batches without adding valid rows or replacing existing items", () => {
  const existing = saveSetupMenuItem(freshManualSetup(), draft, "GBP", crypto.randomUUID()).value;
  const coffee = { name: "Coffee", category: "Drinks", price: 2.5 };
  for (const [source, expected] of [
    ['{"items": [}', /Enter valid JSON/],
    [JSON.stringify([coffee]), /object with an "items" array/],
    [JSON.stringify({ items: [] }), /at least one item/],
    [JSON.stringify({ items: [coffee, { ...coffee, price: 3.495 }] }), /Item 2 .*price/],
    [
      JSON.stringify({ items: [coffee, { ...coffee, name: " coffee " }] }),
      /Item 2 .*already exists/,
    ],
    [JSON.stringify({ items: [coffee, { ...coffee, name: " tea " }] }), /Item 2 .*already exists/],
    [
      JSON.stringify({ items: [coffee, { ...coffee, details: { visible: "false" } }] }),
      /Item 2 \(details\.visible\)/,
    ],
  ]) {
    const rejected = importSetupMenu(existing, source, "GBP");
    assert.equal(rejected.ok, false);
    assert.match(rejected.errors[0], expected);
    assert.deepEqual(
      existing.menu.map(({ name }) => name),
      ["Tea"],
    );
  }
  const accepted = importSetupMenu(existing, JSON.stringify({ items: [coffee] }), "GBP");
  assert.equal(accepted.value.menu[1].price, 2.5);
  const full = { ...existing, menu: Array(200).fill(existing.menu[0]) };
  assert.match(
    importSetupMenu(full, JSON.stringify({ items: [coffee] }), "GBP").errors[0],
    /200 items/,
  );
});

test("Quick add returns validation errors across rows, including individual choice locations", () => {
  const value = saveSetupMenuItem(freshManualSetup(), draft, "GBP", crypto.randomUUID()).value;
  const source = JSON.stringify({
    items: [
      { name: "", category: "", price: "-3" },
      { name: " tea ", category: "Drinks", price: "2.50" },
      {
        name: "Milkshake",
        category: "Drinks",
        price: "4",
        details: { visible: "yes", available: "no" },
      },
      {
        name: "Coffee",
        category: "Drinks",
        price: "3",
        details: {
          optionGroups: [
            {
              id: "extras",
              name: "Extras",
              required: false,
              multiple: true,
              choices: [
                { id: "shot", label: "Extra shot", price: "-0.50" },
                { id: "foam", label: "Foam", price: "-0.75" },
              ],
            },
          ],
        },
      },
    ],
  });

  const result = importSetupMenu(value, source, "GBP");
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 8);
  assert.match(result.errors[0], /Item 1\. Enter an item name/);
  assert.match(result.errors[1], /Item 1\. Enter a category/);
  assert.match(result.errors[2], /Item 1\. Enter a price/);
  assert.match(result.errors[3], /Item 2 \(tea\).*already exists/);
  assert.match(result.errors[4], /Item 3 \(details\.(visible|available)\)/);
  assert.match(result.errors[5], /Item 3 \(details\.(visible|available)\)/);
  assert.match(result.errors[6], /Item 4 \(Coffee\), choice group 1, choice 1.*price/);
  assert.match(result.errors[7], /Item 4 \(Coffee\), choice group 1, choice 2.*price/);
  assert.deepEqual(
    value.menu.map(({ name }) => name),
    ["Tea"],
  );
});

test("service requires an explicit timezone, ordering day and usable hours while allowing overnight service", () => {
  const state = freshManualSetup();
  assert.ok(validateService(state.service).timezone);
  state.service.timezone = "invalid/zone";
  assert.ok(validateService(state.service).timezone);
  state.service.timezone = "Europe/London";
  assert.deepEqual(validateService(state.service), {});
  state.service.days[0] = { ...state.service.days[0], from: "18:00", to: "02:00" };
  assert.deepEqual(validateService(state.service), {});
  state.service.days[0].to = "18:00";
  assert.ok(validateService(state.service)["day-0-to"]);
  state.service.days[0].to = "25:00";
  assert.ok(validateService(state.service)["day-0-to"]);
  state.service.days = state.service.days.map((day) => ({ ...day, open: false }));
  assert.ok(validateService(state.service).hours);
});
test("billing requires explicit tax handling, validates rates and keeps planned online payments distinct from live activation", () => {
  const state = configured();
  assert.deepEqual(validateBilling(state.billing, "GBP"), {});
  state.billing.taxMode = "";
  assert.ok(validateBilling(state.billing, "GBP").taxMode);
  state.billing.taxMode = "added";
  for (const rate of ["", "-1", "101", "1e1", "5.001"]) {
    state.billing.taxRate = rate;
    assert.ok(validateBilling(state.billing, "GBP").taxRate);
  }
  state.billing.taxRate = "5.5";
  assert.deepEqual(validateBilling(state.billing, "GBP"), {});
  state.billing.serviceCharge = "2.001";
  assert.ok(validateBilling(state.billing, "GBP").serviceCharge);
  state.billing.serviceCharge = "";
  state.billing.counter = false;
  assert.ok(validateBilling(state.billing, "GBP").payment);
  state.billing.online = true;
  assert.deepEqual(validateBilling(state.billing, "GBP"), {});
  assert.equal(setupReadiness(state, details).valid.billing, true);
});
test("sample bills handle added and included tax plus fixed charges using the menu currency precision", () => {
  const billing = {
    ...freshManualSetup().billing,
    taxMode: "added",
    taxRate: "10",
    serviceCharge: "2.50",
  };
  assert.deepEqual(previewBill(20, "GBP", billing), {
    subtotal: 20,
    tax: 2,
    charge: 2.5,
    total: 24.5,
  });
  assert.deepEqual(previewBill(22, "GBP", { ...billing, taxMode: "included" }), {
    subtotal: 22,
    tax: 2,
    charge: 2.5,
    total: 24.5,
  });
  assert.equal(previewBill(101, "JPY", { ...billing, serviceCharge: "0" }).total, 111);
  assert.equal(
    previewBill(1.125, "KWD", { ...billing, taxMode: "none", serviceCharge: "0.001" }).total,
    1.126,
  );
});
test("team entries require a name and panels while earlier contact data remains optional", () => {
  assert.deepEqual(validateSetupTeam([]), {});
  const person = {
    id: crypto.randomUUID(),
    name: "Alex",
    email: "alex@example.com",
    panels: ["floor", "cashier"],
  };
  assert.deepEqual(validateSetupTeam([person]), {});
  assert.ok(validateSetupTeam([{ ...person, panels: [] }])["member-0-panels"]);
  const { panels, ...legacy } = person;
  assert.deepEqual(
    manualSetupSchema.parse({ ...freshManualSetup(), team: [{ ...legacy, role: "floor" }] }).team[0]
      .panels,
    ["floor"],
  );
  assert.ok(validateSetupTeam([{ ...person, name: " " }])["member-0-name"]);
  assert.deepEqual(
    validateSetupTeam([
      person,
      { ...person, id: crypto.randomUUID(), email: " ALEX@example.com " },
    ]),
    {},
  );
  assert.deepEqual(validateSetupTeam([{ ...person, email: "" }]), {});
  assert.equal(
    manualSetupSchema.safeParse({ ...freshManualSetup(), team: [{ ...person, role: "owner" }] })
      .success,
    false,
  );
});
test("counter-only setup completes without tables after an explicit table task review", () => {
  const state = configured();
  state.tableService = false;
  state.tables = [];
  assert.equal(setupReadiness(state, details).valid.tables, false);
  state.reviewed.push("tables");
  state.testSignature = setupSignature(state, details);
  assert.equal(setupReadiness(state, details).ready, true);
});
test("guest services keep legacy names and artwork in a flat saved list", () => {
  const state = configured();
  const { guestServices: _, ...oldDraft } = state;
  const restored = manualSetupSchema.parse({
    ...oldDraft,
    service: { ...state.service, requests: ["help", "water"] },
  });
  assert.deepEqual(
    restored.guestServices.services.map((service) => service.id),
    ["staff", "water"],
  );
  const category = { id: "family", name: "Family dining", icon: "group", artwork: "staff" };
  const custom = {
    id: "highchair",
    name: "High chair",
    icon: "group",
    categoryId: category.id,
    tableIds: [state.tables[0].id],
    format: { kind: "quantity", unit: "high chair", limit: 3 },
  };
  const saved = manualSetupSchema.parse(
    JSON.parse(
      JSON.stringify({
        ...state,
        guestServices: { enabled: true, categories: [category], services: [custom] },
      }),
    ),
  );
  assert.deepEqual(saved.guestServices.services, [
    {
      id: "highchair",
      name: "High chair",
      icon: "group",
      artwork: "staff",
      placeholder: "Could someone come by our table?",
    },
  ]);
  assert.deepEqual(manualSetupSchema.parse(JSON.parse(JSON.stringify(saved))), saved);
  assert.ok(setupStepErrors("services", saved, "GBP").guestServices);
  saved.guestServices.services.push(restored.guestServices.services[0]);
  assert.deepEqual(setupStepErrors("services", saved, "GBP"), {});
  saved.guestServices.services = Array.from({ length: 21 }, (_, index) => ({
    ...custom,
    id: String(index),
    name: `Service ${index}`,
    artwork: null,
    placeholder: "Please help.",
  }));
  assert.ok(setupStepErrors("services", manualSetupSchema.parse(saved), "GBP").guestServices);
  saved.guestServices.services.pop();
  assert.deepEqual(setupStepErrors("services", saved, "GBP"), {});
  saved.guestServices.services = [];
  assert.ok(setupStepErrors("services", saved, "GBP").guestServices);
  saved.tableService = false;
  assert.deepEqual(setupStepErrors("services", saved, "GBP"), {});
});

test("guest-service drafts accept picker glyphs and still display older icons", () => {
  const [service] = guestServiceDefaults(["water"]).services;
  assert.equal(
    guestServiceIconPickerValue(service.icon),
    "material-symbols:water-drop-outline-rounded",
  );
  for (const icon of [
    "material-symbols:local-cafe-rounded",
    "material-symbols:local-cafe-outline-rounded",
    null,
  ]) {
    assert.equal(guestServiceSchema.parse({ ...service, icon }).icon, icon);
    assert.equal(guestServiceIconPickerValue(icon), icon);
  }
  assert.equal(
    guestServiceSchema.safeParse({ ...service, icon: "material-symbols:unknown-rounded" }).success,
    false,
  );
});

test("old walkthrough signatures compact without losing readiness or duplicating photos", () => {
  const state = configured();
  const image = "data:image/webp;base64," + "A".repeat(680000);
  state.menu = state.menu.map((item) => ({ ...item, details: { ...item.details, image } }));
  const { branding: _branding, ...legacyDetails } = details;
  const legacySignature = JSON.stringify([
    legacyDetails,
    state.menu,
    state.tableService,
    state.tables,
    state.guestServices,
    state.service,
    state.billing,
    state.team,
  ]);
  const restored = { ...state, testSignature: legacySignature };
  writeManualSetupDraft(restored);
  const compact = readManualSetupDraft().value;
  assert.ok(compact.testSignature.length < 40);
  assert.equal(compact.testSignature, setupSignature(compact, details));
  assert.equal(compact.menu[0].details.image, image);
  const menu = [
    { ...state.menu[0], details: { ...state.menu[0].details, image: "" } },
    ...state.menu.slice(1),
  ];
  assert.notEqual(setupSignature({ ...compact, menu }, details), compact.testSignature);
});

test("requests use the service name and optional guest text without submitting the placeholder", () => {
  const [staff, cutlery] = guestServiceDefaults(["staff", "cutlery"]).services;
  assert.deepEqual(describeServiceRequest(staff, "  "), { label: "Call waiter", message: "" });
  assert.deepEqual(describeServiceRequest(cutlery, "  2 spoons\n1 fork  "), {
    label: "Cutlery",
    message: "2 spoons\n1 fork",
  });
  assert.equal(describeServiceRequest(cutlery, "x".repeat(serviceNoteLimit + 1)), null);
  assert.equal(guestServiceSchema.safeParse({ ...cutlery, placeholder: " " }).success, false);
  const image = "data:image/webp;base64,UklGRg==";
  assert.deepEqual(
    guestServiceSchema.parse({ ...cutlery, image, placeholder: "A spoon\nA fork" }),
    { ...cutlery, image, placeholder: "A spoon\nA fork" },
  );
  assert.equal(
    guestServiceSchema.safeParse({ ...cutlery, image: "data:image/svg+xml;base64,AAAA" }).success,
    false,
  );
});
test("optional-only menu drafts remain protected while a retained category is not an unfinished item", () => {
  const state = configured();
  assert.equal(hasSetupMenuDraft(state), false);
  state.menuDraft.category = "Drinks";
  assert.equal(hasSetupMenuDraft(state), false);
  for (const key of ["shortDescription", "fullDescription", "image", "customerLabel"]) {
    const changed = structuredClone(state);
    changed.menuDraft.details[key] = "unfinished";
    assert.equal(hasSetupMenuDraft(changed), true);
    assert.equal(setupReadiness(changed, details).valid.menu, false);
  }
});
test("preview drafts round-trip with unsaved edits and survive blocked storage without overwriting corrupt drafts", () => {
  const saved = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  assert.equal(writeBusinessDetailsDraft(details), true);
  assert.equal(JSON.parse(saved.get(detailsDraftKey)).email, "");
  assert.deepEqual(readBusinessDetailsDraft(), details);
  const state = {
    ...configured(),
    step: "tables",
    menuDraft: { ...draft, name: "Unfinished coffee" },
  };
  assert.equal(writeManualSetupDraft(state), true);
  assert.deepEqual(readManualSetupDraft().value, state);
  globalThis.sessionStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem() {
      throw new Error("quota exceeded");
    },
  };
  const latest = { ...state, step: "service" };
  assert.equal(writeManualSetupDraft(latest), false);
  assert.deepEqual(readManualSetupDraft().value, latest);
  assert.equal(JSON.parse(saved.get(manualDraftKey)).step, "tables");
  globalThis.sessionStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  saved.set(manualDraftKey, "{broken");
  assert.equal(writeManualSetupDraft(state), false);
  assert.equal(saved.get(manualDraftKey), "{broken");
  assert.ok(readManualSetupDraft().issue);
  saved.set(detailsDraftKey, "{broken details");
  assert.equal(writeBusinessDetailsDraft(details), false);
  assert.equal(saved.get(detailsDraftKey), "{broken details");
  assert.deepEqual(readBusinessDetailsDraft(), details);
  globalThis.sessionStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(writeManualSetupDraft(state), false);
  assert.deepEqual(readManualSetupDraft().value, state);
  assert.ok(readManualSetupDraft().issue);
  assert.equal(writeBusinessDetailsDraft(details), false);
  assert.deepEqual(readBusinessDetailsDraft(), details);
  delete globalThis.sessionStorage;
});
test("manual screens are preview-only and do not import live operation commands", () => {
  for (const name of ["manual-setup-onboarding", "manual-setup-settings", "manual-setup-inventory"])
    assert.doesNotMatch(
      readFileSync(new URL(`../components/owner/${name}.tsx`, import.meta.url), "utf8"),
      /from ["']@\/lib\/(live|supabase|customer-visit-adapter|restaurant-preview)/,
    );
  const route = readFileSync(
    new URL("../app/(public)/onboarding/page.tsx", import.meta.url),
    "utf8",
  );
  assert.ok(route.indexOf("if (!previewMode)") < route.indexOf("<ManualSetupOnboarding"));
});
