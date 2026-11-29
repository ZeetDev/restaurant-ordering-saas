import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { emptyBusinessMenuDraft } from "../data/static/business-setup.ts";
import { manualSetupSteps } from "../data/static/manual-setup.ts";
import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";

import {
  businessMenuDraftSchema,
  setupMenuDetailsSchema,
  validateBusinessMenu,
  validateBusinessTables,
} from "./business-setup.ts";
import {
  completeManualOnboarding,
  detailsDraftKey,
  freshManualSetup,
  hasSetupMenuDraft,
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
  validateBilling,
  validateService,
  validateSetupTeam,
  writeBusinessDetailsDraft,
  writeManualSetupDraft,
  timezoneForCountry,
} from "./manual-setup-preview.ts";

const details = {
  ...emptyOnboardingBusinessDetails,
  name: "Market Café",
  country: "GB",
  currency: "GBP",
  businessType: "cafe",
  address: "7 Market Street",
  phone: "+44 2079460958",
};

test("country timezone suggestions match the country and support browser aliases", () => {
  const canonical = (zone) =>
    new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  assert.equal(timezoneForCountry("IN", "Europe/London"), canonical("Asia/Kolkata"));
  assert.equal(timezoneForCountry("GB"), "Europe/London");
  assert.equal(timezoneForCountry("US", "America/Los_Angeles"), "America/Los_Angeles");
  assert.equal(timezoneForCountry("US", "Asia/Kolkata"), "America/New_York");
  assert.equal(timezoneForCountry("IN", "Asia/Calcutta"), canonical("Asia/Kolkata"));
  assert.equal(timezoneForCountry("", "Asia/Kolkata"), "");
  assert.equal(timezoneForCountry("XX"), "");
});

test("country changes persist timezone without losing service work or manual corrections", () => {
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
const draft = businessMenuDraftSchema.parse({
  ...emptyBusinessMenuDraft,
  name: "Tea",
  category: "Drinks",
  price: "3.50",
});
function configured() {
  const state = saveSetupMenuItem(freshManualSetup(), draft, "GBP", crypto.randomUUID()).value;
  state.tables = [{ id: crypto.randomUUID(), number: "7", seats: "4" }];
  state.service.timezone = "Europe/London";
  state.billing.taxMode = "none";
  state.reviewed = ["service", "billing", "team"];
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
    ["menu", "tables", "service", "billing", "team", "test", "review"],
  );
  assert.equal(setupLocation("paid"), "setup");
  assert.equal(setupLocation("menu"), "menu");
});
test("onboarding completion migrates old drafts and only opens the panel after required steps", () => {
  const state = configured();
  const { onboardingCompleted, ...oldDraft } = state;
  assert.equal(manualSetupSchema.parse(oldDraft).onboardingCompleted, false);
  assert.equal(
    manualOnboardingDestination(state, { ...details, name: "" }),
    "/onboarding?step=restaurant",
  );
  assert.equal(
    manualOnboardingDestination(state, { ...details, phone: "" }),
    "/onboarding?step=contact",
  );
  assert.equal(completeManualOnboarding(state, details).ok, false);
  state.testSignature = setupSignature(state, details);
  const result = completeManualOnboarding(state, details);
  assert.equal(result.ok, true);
  assert.equal(result.destination, "/workspace?setup=manual");
  assert.equal(result.value.onboardingCompleted, true);
  assert.equal(state.onboardingCompleted, false);
  assert.equal(manualOnboardingDestination(result.value, details), "/workspace?setup=manual");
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
test("team entries remain plans, validate complete pairs and reject duplicate normalized emails", () => {
  assert.deepEqual(validateSetupTeam([]), {});
  const person = {
    id: crypto.randomUUID(),
    name: "Alex",
    email: "alex@example.com",
    role: "floor",
  };
  assert.deepEqual(validateSetupTeam([person]), {});
  assert.ok(validateSetupTeam([{ ...person, name: " " }])["member-0-name"]);
  assert.ok(
    validateSetupTeam([
      person,
      { ...person, id: crypto.randomUUID(), email: " ALEX@example.com " },
    ])["member-1-email"],
  );
  assert.equal(
    manualSetupSchema.safeParse({ ...freshManualSetup(), team: [{ ...person, role: "owner" }] })
      .success,
    false,
  );
});
test("readiness requires a current walkthrough and changes to configuration invalidate it", () => {
  const state = configured();
  assert.equal(setupReadiness(state, details).ready, false);
  state.testSignature = setupSignature(state, details);
  assert.equal(setupReadiness(state, details).ready, true);
  for (const changed of [
    { ...state, menu: state.menu.map((item) => ({ ...item, price: 9 })) },
    { ...state, tables: [] },
    { ...state, service: { ...state.service, timezone: "Asia/Tokyo" } },
    { ...state, billing: { ...state.billing, taxMode: "added", taxRate: "5" } },
  ])
    assert.equal(setupReadiness(changed, details).valid.test, false);
  assert.equal(setupReadiness({ ...state, menuDraft: draft }, details).valid.menu, false);
  assert.equal(setupReadiness(state, { ...details, name: "New name" }).valid.test, false);
  assert.ok(validateBusinessTables([{ ...state.tables[0], seats: "0" }])["table-0-seats"]);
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
