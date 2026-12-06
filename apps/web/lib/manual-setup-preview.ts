import { z } from "zod";

import { staffPanels } from "../data/static/admin-staff";
import { emptyBusinessMenuDetails } from "../data/static/business-setup";
import { countryTimezones } from "../data/static/country-timezones";
import { guestServiceDefaults } from "../data/static/guest-services";
import {
  emptyManualSetup,
  type ManualSetupStep,
  manualSetupSteps,
} from "../data/static/manual-setup";
import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details";

import { businessStartingPrice } from "./business-menu-options";
import { currencyDigits, parseBusinessPrice } from "./business-money";
import {
  type BusinessMenuDraft,
  businessMenuDraftSchema,
  businessMenuItemSchema,
  setupTableDraftSchema,
  validateBusinessMenu,
  validateBusinessTables,
} from "./business-setup";
import { guestServicesSchema, maxGuestServices, minGuestServices } from "./guest-services";
import {
  hasRequiredBrandingLogos,
  type OnboardingBusinessDetails,
  onboardingBusinessDetailsSchema,
  validateOnboardingBusinessDetails,
} from "./onboarding-business-details";
import { restaurantPreview } from "./restaurant-preview";

export const detailsDraftKey = "preview:onboarding:business-details:v1";
export const manualDraftKey = "preview:onboarding:manual-setup:v1";
export const minSetupMenuItems = 3;
const minSetupTables = 2;
const maxSetupMenuItems = 200;
const setupMenuLimitMessage = `Keep up to ${maxSetupMenuItems} items in this setup.`;
const duplicateSetupMenuName = "An item with this name already exists.";
const manualStepIds = manualSetupSteps.map((step) => step.id);
const stepSchema = z.enum(["setup", ...manualStepIds]);
export const manualSetupSchema = z
  .object({
    onboardingCompleted: z.boolean().default(false),
    tableService: z.boolean().default(true),
    menu: z.array(businessMenuItemSchema).max(maxSetupMenuItems),
    menuCategoryOrder: z.array(z.string().min(1).max(60)).max(1200).default([]),
    tables: z.array(setupTableDraftSchema).max(100),
    menuDraft: businessMenuDraftSchema,
    editingId: z.string().uuid().nullable(),
    guestServices: guestServicesSchema.optional(),
    service: z.object({
      timezone: z.string().max(100).default(""),
      days: z
        .array(
          z.object({
            day: z.string().max(10),
            open: z.boolean(),
            from: z.string().max(5),
            to: z.string().max(5),
          }),
        )
        .length(7),
      requests: z
        .array(z.enum(["water", "cutlery", "help"]))
        .max(3)
        .optional(),
    }),
    billing: z.object({
      counter: z.boolean(),
      online: z.boolean(),
      taxMode: z.enum(["", "none", "included", "added"]),
      taxName: z.string().max(40),
      taxRate: z.string().max(7),
      serviceCharge: z.string().max(16),
    }),
    team: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            name: z.string().max(80),
            email: z.string().max(120).default(""),
            role: z.enum(staffPanels).optional(),
            panels: z.array(z.enum(staffPanels)).max(staffPanels.length).optional(),
          })
          .transform(({ role, panels, ...member }) => ({
            ...member,
            panels: [...new Set(panels ?? (role ? [role] : []))],
          })),
      )
      .max(30),
    reviewed: z
      .array(z.enum([...manualStepIds, "test", "review"]))
      .transform((steps) =>
        steps.filter((step): step is ManualSetupStep => step !== "test" && step !== "review"),
      ),
    testSignature: z.string(),
    step: z.preprocess(
      (step) => (step === "test" || step === "review" ? "team" : step),
      stepSchema,
    ),
  })
  .strict()
  .transform(({ guestServices, service: { requests, ...service }, ...value }) => ({
    ...value,
    service,
    guestServices:
      guestServices ??
      guestServiceDefaults(requests?.map((request) => (request === "help" ? "staff" : request))),
  }));
export type ManualSetup = z.infer<typeof manualSetupSchema>;
export type SetupLocation = ManualSetup["step"];
export const freshManualSetup = (): ManualSetup =>
  manualSetupSchema.parse({
    ...emptyManualSetup,
    menuDraft: { ...emptyManualSetup.menuDraft, details: emptyBusinessMenuDetails },
  });

// Design-only browser drafts. These never create an account or a live restaurant.
let detailsMemory: OnboardingBusinessDetails | undefined;
let setupMemory: ManualSetup | undefined;
let setupIssue = "";
export function readBusinessDetailsDraft() {
  if (restaurantPreview.getScope()) {
    const details = restaurantPreview.getSnapshot().localOnboarding?.details;
    if (!details) return { ...emptyOnboardingBusinessDetails };
    return onboardingBusinessDetailsSchema.safeParse(details).data ?? details;
  }
  if (detailsMemory) return detailsMemory;
  try {
    const parsed = onboardingBusinessDetailsSchema.safeParse(
      JSON.parse(sessionStorage.getItem(detailsDraftKey) ?? "null"),
    );
    if (parsed.success) return (detailsMemory = parsed.data);
  } catch {
    /* Browser storage is optional. */
  }
  return detailsMemory ?? { ...emptyOnboardingBusinessDetails };
}
export function writeBusinessDetailsDraft(value: OnboardingBusinessDetails) {
  let timezoneSaved = true;
  if (value.country !== readBusinessDetailsDraft().country) {
    const setup = readManualSetupDraft().value;
    timezoneSaved = writeManualSetupDraft({
      ...setup,
      service: {
        ...setup.service,
        timezone: timezoneForCountry(value.country, deviceTimezone()),
      },
    });
  }
  detailsMemory = value;
  if (restaurantPreview.getScope()) {
    restaurantPreview.dispatch({ type: "localOnboardingDetails", details: value });
    return timezoneSaved;
  }
  try {
    const raw = sessionStorage.getItem(detailsDraftKey);
    if (raw && !onboardingBusinessDetailsSchema.safeParse(JSON.parse(raw)).success) return false;
    sessionStorage.setItem(detailsDraftKey, JSON.stringify(value));
    return timezoneSaved;
  } catch {
    return false;
  }
}

function deviceTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "";
  }
}

function canonicalTimezone(zone: string) {
  if (!zone) return "";
  try {
    return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return "";
  }
}

export function timezonesForCountry(country: string) {
  return [...new Set((countryTimezones[country] ?? []).map(canonicalTimezone).filter(Boolean))];
}

/** Use the preferred timezone when it belongs to the country, otherwise use its default. */
export function timezoneForCountry(country: string, preferred = ""): string {
  const zones = timezonesForCountry(country);
  const preferredZone = canonicalTimezone(preferred);
  if (zones.includes(preferredZone)) return preferredZone;
  // Representative defaults when a country has several timezones.
  const defaults: Record<string, string> = {
    AU: "Australia/Sydney",
    BR: "America/Sao_Paulo",
    CA: "America/Toronto",
    NZ: "Pacific/Auckland",
    RU: "Europe/Moscow",
    US: "America/New_York",
    // These uninhabited territories have no IANA country entry.
    BV: "UTC",
    HM: "UTC",
  };
  return canonicalTimezone(defaults[country] ?? zones[0] ?? "");
}
export function readManualSetupDraft(): { value: ManualSetup; issue: string } {
  const draft = readStoredManualSetupDraft();
  const { country } = readBusinessDetailsDraft();
  if (!country) return draft;

  const saved = draft.value.service.timezone;
  const canonical = canonicalTimezone(saved);
  if (canonical && timezoneForCountry(country, saved) === canonical) return draft;

  const timezone = timezoneForCountry(country, deviceTimezone());
  if (timezone === saved) return draft;
  return { ...draft, value: { ...draft.value, service: { ...draft.value.service, timezone } } };
}

function readStoredManualSetupDraft(): { value: ManualSetup; issue: string } {
  if (restaurantPreview.getScope())
    return {
      value:
        manualSetupSchema.safeParse(restaurantPreview.getSnapshot().localOnboarding?.setup).data ??
        freshManualSetup(),
      issue: "",
    };
  if (setupMemory) return { value: setupMemory, issue: setupIssue };
  try {
    const raw = sessionStorage.getItem(manualDraftKey);
    if (raw) {
      const parsed = manualSetupSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        setupMemory = {
          ...parsed.data,
          testSignature: compactTestSignature(parsed.data.testSignature),
        };
        return { value: setupMemory, issue: "" };
      }
      return {
        value: setupMemory ?? freshManualSetup(),
        issue:
          "This saved setup could not be read. Your original draft has been kept. Changes will stay in this tab.",
      };
    }
    return { value: setupMemory ?? freshManualSetup(), issue: "" };
  } catch {
    return {
      value: setupMemory ?? freshManualSetup(),
      issue: "Browser storage is unavailable. Keep this tab open to retain your setup.",
    };
  }
}
export function writeManualSetupDraft(
  value: ManualSetup,
  { keepInMemoryOnFailure = true, publishTeam = false } = {},
) {
  const next = { ...value, testSignature: compactTestSignature(value.testSignature) };
  if (restaurantPreview.getScope()) {
    restaurantPreview.dispatch({ type: "localOnboardingSetup", setup: next, publishTeam });
    return true;
  }
  if (keepInMemoryOnFailure) setupMemory = next;
  try {
    const raw = sessionStorage.getItem(manualDraftKey);
    if (raw && !manualSetupSchema.safeParse(JSON.parse(raw)).success) {
      setupIssue =
        "The saved draft could not be read. Your changes are kept in this tab and the original draft is preserved.";
      return false;
    }
    sessionStorage.setItem(manualDraftKey, JSON.stringify(next));
    setupMemory = next;
    setupIssue = "";
    return true;
  } catch {
    setupIssue = "Browser storage is unavailable. Keep this tab open to retain your latest setup.";
    return false;
  }
}
export function tableSetupTestPath(tableId: string) {
  return `/onboarding?step=test&table=${encodeURIComponent(tableId)}`;
}
export function setupLocation(value: string): SetupLocation {
  if (value === "test" || value === "review") return "team";
  return stepSchema.safeParse(value).success ? (value as SetupLocation) : "setup";
}
export function validateService(value: ManualSetup["service"]) {
  const errors: Record<string, string> = {};
  if (!canonicalTimezone(value.timezone))
    errors.timezone = "Choose a country in Restaurant details to set your timezone.";
  if (!value.days.some((day) => day.open)) errors.hours = "Choose at least one ordering day.";
  value.days.forEach((day, index) => {
    if (!day.open) return;
    for (const key of ["from", "to"] as const)
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(day[key]))
        errors[`day-${index}-${key}`] = "Enter a valid time.";
    if (day.from === day.to)
      errors[`day-${index}-to`] = "Closing time must differ from opening time.";
  });
  return errors;
}
export function validateBilling(value: ManualSetup["billing"], currency: string) {
  const errors: Record<string, string> = {};
  if (!value.counter && !value.online) errors.payment = "Choose at least one payment option.";
  if (!value.taxMode) errors.taxMode = "Choose how tax applies to your prices.";
  if (value.taxMode === "added" || value.taxMode === "included") {
    if (!value.taxName.trim()) errors.taxName = "Enter a tax label.";
    if (
      !/^\d{1,3}(\.\d{1,2})?$/.test(value.taxRate) ||
      Number(value.taxRate) > 100 ||
      Number(value.taxRate) <= 0
    )
      errors.taxRate = "Enter a rate greater than 0 and up to 100%.";
  }
  if (value.serviceCharge && parseBusinessPrice(value.serviceCharge, currency, true) === null)
    errors.serviceCharge = "Enter a valid fixed charge in your menu currency.";
  return errors;
}
export function validateSetupTeam(value: ManualSetup["team"]) {
  const errors: Record<string, string> = {};
  value.forEach((member, i) => {
    if (!member.name.trim()) errors[`member-${i}-name`] = "Enter this team member’s name.";
    if (!member.panels.length) errors[`member-${i}-panels`] = "Choose at least one panel.";
    if (member.email.trim() && !z.email().safeParse(member.email.trim()).success)
      errors[`member-${i}-email`] = "Enter a valid email address or leave this blank.";
  });
  return errors;
}
const menuNameKey = (name: string) => name.trim().toLowerCase();

function buildSetupMenuItem(draft: BusinessMenuDraft, currency: string, id: string) {
  const price = businessStartingPrice(draft.details.optionGroups, currency) ?? draft.price;
  return businessMenuItemSchema.parse({
    ...draft,
    id,
    name: draft.name.trim(),
    category: draft.category.trim(),
    price: parseBusinessPrice(price, currency)! / 10 ** currencyDigits(currency),
  });
}

export function saveSetupMenuItem(
  value: ManualSetup,
  draft: BusinessMenuDraft,
  currency: string,
  id: string,
) {
  const errors = validateBusinessMenu(draft, currency);
  if (
    value.menu.some(
      (item) => item.id !== value.editingId && menuNameKey(item.name) === menuNameKey(draft.name),
    )
  )
    errors.name = duplicateSetupMenuName;
  if (!value.editingId && value.menu.length >= maxSetupMenuItems)
    errors.name = setupMenuLimitMessage;
  if (Object.keys(errors).length) return { errors, value };
  const item = buildSetupMenuItem(draft, currency, value.editingId ?? id);
  return {
    errors,
    value: {
      ...value,
      menu: value.editingId
        ? value.menu.map((entry) => (entry.id === value.editingId ? item : entry))
        : [...value.menu, item],
      menuDraft: businessMenuDraftSchema.parse({
        ...emptyManualSetup.menuDraft,
        category: item.category,
        details: emptyBusinessMenuDetails,
      }),
      editingId: null,
    },
  };
}

const setupMenuImportSchema = z.strictObject({
  items: z
    .array(z.unknown())
    .min(1, "Add at least one item to the items array.")
    .max(maxSetupMenuItems, setupMenuLimitMessage),
});
const setupMenuImportItemSchema = businessMenuDraftSchema.extend({
  name: businessMenuDraftSchema.shape.name.default(""),
  category: businessMenuDraftSchema.shape.category.default(""),
  price: z
    .union([z.string(), z.number().transform(String)])
    .pipe(businessMenuDraftSchema.shape.price)
    .default(""),
});

export function importSetupMenu(
  value: ManualSetup,
  source: string,
  currency: string,
): { ok: true; value: ManualSetup; count: number } | { ok: false; errors: string[] } {
  let input: unknown;
  try {
    input = JSON.parse(source);
  } catch {
    return { ok: false, errors: ["Enter valid JSON with double quotes and no trailing commas."] };
  }

  const parsed = setupMenuImportSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) =>
        issue.code === "invalid_type" ? 'Use a JSON object with an "items" array.' : issue.message,
      ),
    };
  }

  const { items } = parsed.data;
  const errors =
    value.menu.length + items.length > maxSetupMenuItems ? [setupMenuLimitMessage] : [];
  const names = new Set(value.menu.map(({ name }) => menuNameKey(name)));
  const drafts: BusinessMenuDraft[] = [];
  for (const [index, item] of items.entries()) {
    const row = `Item ${index + 1}`;
    const parsedItem = setupMenuImportItemSchema.safeParse(item);
    if (!parsedItem.success) {
      for (const { path, message } of parsedItem.error.issues) {
        errors.push(`${row}${path.length ? ` (${path.join(".")})` : ""}. ${message}`);
      }
      continue;
    }

    const draft = parsedItem.data;
    const name = draft.name.trim();
    const key = menuNameKey(name);
    const itemErrors = validateBusinessMenu(draft, currency);
    if (key && names.has(key)) itemErrors.name ??= duplicateSetupMenuName;
    if (key) names.add(key);
    const label = name ? `${row} (${name})` : row;
    for (const [field, message] of Object.entries(itemErrors)) {
      const location = [...field.matchAll(/(group|choice|rule|change)-(\d+)/g)].map(
        ([, part, position]) =>
          `${part === "group" ? "choice group" : part} ${Number(position) + 1}`,
      );
      errors.push(`${[label, ...location].join(", ")}. ${message}`);
    }
    drafts.push(draft);
  }
  if (errors.length) return { ok: false, errors };

  const appended = drafts.map((draft) => buildSetupMenuItem(draft, currency, crypto.randomUUID()));
  return {
    ok: true,
    count: appended.length,
    value: { ...value, menu: [...value.menu, ...appended] },
  };
}

export function setupSignature(value: ManualSetup, details: OnboardingBusinessDetails) {
  const { branding: _branding, ...operationalDetails } = details;
  return compactTestSignature(
    JSON.stringify([
      operationalDetails,
      value.menu,
      value.tableService,
      value.tables,
      value.guestServices,
      value.service,
      value.billing,
      value.team,
    ]),
  );
}

function compactTestSignature(signature: string) {
  // Older drafts kept the full snapshot. Compact it without marking stale tests complete.
  if (!signature.startsWith("[")) return signature;
  // FNV-1a is a local change detector. The preview signature grants no operational authority.
  let hash = 0x811c9dc5;
  for (let index = 0; index < signature.length; index++) {
    hash = Math.imul(hash ^ signature.charCodeAt(index), 0x01000193);
  }
  return `v2:${signature.length}:${(hash >>> 0).toString(16)}`;
}
export function hasSetupMenuDraft(value: ManualSetup) {
  return !!(
    value.editingId ||
    value.menuDraft.name.trim() ||
    value.menuDraft.price.trim() ||
    JSON.stringify(value.menuDraft.details) !== JSON.stringify(emptyBusinessMenuDetails)
  );
}

export function setupMenuRequirements({ menu }: ManualSetup) {
  const itemsNeeded = Math.max(0, minSetupMenuItems - menu.length);
  const hasOrderableItem = menu.some((item) => item.details.visible && item.details.available);
  return { itemsNeeded, hasOrderableItem, met: itemsNeeded === 0 && hasOrderableItem };
}

export function setupTablesNeeded({ tableService, tables }: ManualSetup) {
  return tableService ? Math.max(0, minSetupTables - tables.length) : 0;
}

export function setupReadiness(value: ManualSetup, details: OnboardingBusinessDetails) {
  const basic = Object.keys(validateOnboardingBusinessDetails(details)).length === 0;
  const valid = {
    menu: setupMenuRequirements(value).met && !hasSetupMenuDraft(value),
    tables: value.tableService
      ? !Object.keys(setupStepErrors("tables", value, details.currency)).length
      : value.reviewed.includes("tables"),
    services: value.reviewed.includes("services") && !guestServicesError(value),
    service:
      value.reviewed.includes("service") && !Object.keys(validateService(value.service)).length,
    billing:
      value.reviewed.includes("billing") &&
      !Object.keys(validateBilling(value.billing, details.currency)).length,
    team: value.reviewed.includes("team") && !Object.keys(validateSetupTeam(value.team)).length,
  };
  return {
    basic,
    valid,
    ready:
      basic && hasRequiredBrandingLogos(details.branding) && Object.values(valid).every(Boolean),
    completed: Object.values(valid).filter(Boolean).length,
    total: manualSetupSteps.length,
  };
}
export function setupStepErrors(
  step: ManualSetupStep,
  value: ManualSetup,
  currency: string,
): Record<string, string> {
  if (step === "services") {
    const error = guestServicesError(value);
    return error ? { guestServices: error } : {};
  }
  if (step === "service") return validateService(value.service);
  if (step === "billing") return validateBilling(value.billing, currency);
  if (step === "team") return validateSetupTeam(value.team);
  if (step === "tables" && value.tableService) {
    if (setupTablesNeeded(value))
      return { tables: `Add at least ${minSetupTables} tables to continue.` };
    return validateBusinessTables(value.tables);
  }
  return {};
}

function guestServicesError({ tableService, guestServices }: ManualSetup) {
  const count = guestServices.services.length;
  if (tableService && count < minGuestServices)
    return `Add at least ${minGuestServices} guest services to continue.`;
  if (count > maxGuestServices)
    return `Reduce your list to ${maxGuestServices} guest services to continue.`;
}

/** Preview navigation only: completing setup never activates live service. */
export function manualOnboardingDestination(
  value: ManualSetup,
  details: OnboardingBusinessDetails,
) {
  if (Object.keys(validateOnboardingBusinessDetails(details, "restaurant")).length)
    return "/onboarding?step=restaurant";
  if (Object.keys(validateOnboardingBusinessDetails(details, "contact")).length)
    return "/onboarding?step=contact";
  if (value.onboardingCompleted) return "/admin";
  if (!hasRequiredBrandingLogos(details.branding) || !details.branding?.reviewed)
    return "/onboarding?step=branding";
  const readiness = setupReadiness(value, details);
  const pending = manualSetupSteps.find((task) => !readiness.valid[task.id]);
  return `/onboarding?step=${pending?.id ?? "team"}`;
}

export function completeManualOnboarding(value: ManualSetup, details: OnboardingBusinessDetails) {
  if (!value.onboardingCompleted && !setupReadiness(value, details).ready)
    return { ok: false as const, value, destination: manualOnboardingDestination(value, details) };
  return {
    ok: true as const,
    value: { ...value, onboardingCompleted: true, step: "team" as const },
    destination: "/admin",
  };
}
export function previewBill(amount: number, currency: string, billing: ManualSetup["billing"]) {
  const scale = 10 ** currencyDigits(currency);
  const subtotal = Math.round(amount * scale);
  const rate = Number(billing.taxRate) || 0;
  const tax =
    billing.taxMode === "added"
      ? Math.round((subtotal * rate) / 100)
      : billing.taxMode === "included"
        ? Math.round(subtotal - subtotal / (1 + rate / 100))
        : 0;
  const charge = billing.serviceCharge
    ? (parseBusinessPrice(billing.serviceCharge, currency, true) ?? 0)
    : 0;
  return {
    subtotal: subtotal / scale,
    tax: tax / scale,
    charge: charge / scale,
    total: (subtotal + (billing.taxMode === "added" ? tax : 0) + charge) / scale,
  };
}
