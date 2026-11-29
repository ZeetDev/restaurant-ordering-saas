import { z } from "zod";

import { emptyBusinessMenuDetails } from "../data/static/business-setup";
import { countryTimezones } from "../data/static/country-timezones";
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
import {
  type OnboardingBusinessDetails,
  onboardingBusinessDetailsSchema,
  validateOnboardingBusinessDetails,
} from "./onboarding-business-details";

export const detailsDraftKey = "preview:onboarding:business-details:v1";
export const manualDraftKey = "preview:onboarding:manual-setup:v1";
const stepSchema = z.enum([
  "setup",
  "menu",
  "tables",
  "service",
  "billing",
  "team",
  "test",
  "review",
]);
export const manualSetupSchema = z
  .object({
    onboardingCompleted: z.boolean().default(false),
    tableService: z.boolean().default(true),
    menu: z.array(businessMenuItemSchema).max(200),
    menuCategoryOrder: z.array(z.string().min(1).max(60)).max(1200).default([]),
    tables: z.array(setupTableDraftSchema).max(100),
    menuDraft: businessMenuDraftSchema,
    editingId: z.string().uuid().nullable(),
    service: z.object({
      timezone: z.string().max(100),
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
      requests: z.array(z.enum(["water", "cutlery", "help"])).max(3),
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
        z.object({
          id: z.string().uuid(),
          name: z.string().max(80),
          email: z.string().max(120),
          role: z.enum(["manager", "kitchen", "floor", "cashier"]),
        }),
      )
      .max(30),
    reviewed: z.array(z.enum(["menu", "tables", "service", "billing", "team", "test", "review"])),
    testSignature: z.string(),
    step: stepSchema,
  })
  .strict();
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
    let deviceTimezone = "";
    try {
      deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // Country selection still works without device timezone information.
    }
    timezoneSaved = writeManualSetupDraft({
      ...setup,
      service: { ...setup.service, timezone: timezoneForCountry(value.country, deviceTimezone) },
    });
  }
  detailsMemory = value;
  try {
    const raw = sessionStorage.getItem(detailsDraftKey);
    if (raw && !onboardingBusinessDetailsSchema.safeParse(JSON.parse(raw)).success) return false;
    sessionStorage.setItem(detailsDraftKey, JSON.stringify(value));
    return timezoneSaved;
  } catch {
    return false;
  }
}

/** Suggest a country timezone; the Service field remains editable for regional differences. */
export function timezoneForCountry(country: string, preferred = ""): string {
  const zones = countryTimezones[country] ?? [];
  const canonical = (zone: string) => {
    try {
      return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
    } catch {
      return "";
    }
  };
  const preferredZone = preferred ? canonical(preferred) : "";
  const match = zones.find((zone) => preferredZone && canonical(zone) === preferredZone);
  // Representative suggestions when device location cannot disambiguate a large country.
  const defaults: Record<string, string> = {
    AU: "Australia/Sydney",
    BR: "America/Sao_Paulo",
    CA: "America/Toronto",
    NZ: "Pacific/Auckland",
    RU: "Europe/Moscow",
    US: "America/New_York",
  };
  return canonical(match ?? defaults[country] ?? zones[0] ?? "");
}
export function readManualSetupDraft(): { value: ManualSetup; issue: string } {
  if (setupMemory) return { value: setupMemory, issue: setupIssue };
  try {
    const raw = sessionStorage.getItem(manualDraftKey);
    if (raw) {
      const parsed = manualSetupSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return { value: (setupMemory = parsed.data), issue: "" };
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
export function writeManualSetupDraft(value: ManualSetup) {
  setupMemory = value;
  try {
    const raw = sessionStorage.getItem(manualDraftKey);
    if (raw && !manualSetupSchema.safeParse(JSON.parse(raw)).success) {
      setupIssue =
        "The saved draft could not be read. Your changes are kept in this tab and the original draft is preserved.";
      return false;
    }
    sessionStorage.setItem(manualDraftKey, JSON.stringify(value));
    setupIssue = "";
    return true;
  } catch {
    setupIssue = "Browser storage is unavailable. Keep this tab open to retain your latest setup.";
    return false;
  }
}
export function setupLocation(value: string): SetupLocation {
  return stepSchema.safeParse(value).success ? (value as SetupLocation) : "setup";
}
export function validateService(value: ManualSetup["service"]) {
  const errors: Record<string, string> = {};
  try {
    if (!value.timezone) throw new Error();
    new Intl.DateTimeFormat("en", { timeZone: value.timezone });
  } catch {
    errors.timezone = "Choose your restaurant’s timezone.";
  }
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
  const emails = new Set<string>();
  value.forEach((member, i) => {
    if (!member.name.trim()) errors[`member-${i}-name`] = "Enter this team member’s name.";
    const email = member.email.trim().toLowerCase();
    if (!z.string().email().max(120).safeParse(email).success)
      errors[`member-${i}-email`] = "Enter a valid email address.";
    else if (emails.has(email))
      errors[`member-${i}-email`] = "This email is already on the team list.";
    emails.add(email);
  });
  return errors;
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
      (item) =>
        item.id !== value.editingId &&
        item.name.trim().toLowerCase() === draft.name.trim().toLowerCase(),
    )
  )
    errors.name = "An item with this name already exists.";
  if (!value.editingId && value.menu.length >= 200)
    errors.name = "Keep up to 200 items in this setup.";
  if (Object.keys(errors).length) return { errors, value };
  const price = businessStartingPrice(draft.details.optionGroups, currency) ?? draft.price;
  const item = businessMenuItemSchema.parse({
    ...draft,
    id: value.editingId ?? id,
    name: draft.name.trim(),
    category: draft.category.trim(),
    price: parseBusinessPrice(price, currency)! / 10 ** currencyDigits(currency),
  });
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
export function setupSignature(value: ManualSetup, details: OnboardingBusinessDetails) {
  return JSON.stringify([
    details,
    value.menu,
    value.tableService,
    value.tables,
    value.service,
    value.billing,
    value.team,
  ]);
}
export function hasSetupMenuDraft(value: ManualSetup) {
  return !!(
    value.editingId ||
    value.menuDraft.name.trim() ||
    value.menuDraft.price.trim() ||
    JSON.stringify(value.menuDraft.details) !== JSON.stringify(emptyBusinessMenuDetails)
  );
}
export function setupReadiness(value: ManualSetup, details: OnboardingBusinessDetails) {
  const basic = Object.keys(validateOnboardingBusinessDetails(details)).length === 0;
  const valid = {
    menu:
      value.menu.some((item) => item.details.visible && item.details.available) &&
      !hasSetupMenuDraft(value),
    tables: value.tableService
      ? value.tables.length > 0 && !Object.keys(validateBusinessTables(value.tables)).length
      : value.reviewed.includes("tables"),
    service:
      value.reviewed.includes("service") && !Object.keys(validateService(value.service)).length,
    billing:
      value.reviewed.includes("billing") &&
      !Object.keys(validateBilling(value.billing, details.currency)).length,
    team: value.reviewed.includes("team") && !Object.keys(validateSetupTeam(value.team)).length,
    test: value.testSignature === setupSignature(value, details),
    review: false,
  };
  return {
    basic,
    valid,
    ready:
      basic &&
      Object.entries(valid)
        .filter(([key]) => key !== "review")
        .every(([, done]) => done),
    completed: Object.values(valid).filter(Boolean).length,
    total: manualSetupSteps.length - 1,
  };
}
export function setupStepErrors(step: ManualSetupStep, value: ManualSetup, currency: string) {
  if (step === "service") return validateService(value.service);
  if (step === "billing") return validateBilling(value.billing, currency);
  if (step === "team") return validateSetupTeam(value.team);
  if (step === "tables") return value.tableService ? validateBusinessTables(value.tables) : {};
  return {};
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
  if (value.onboardingCompleted) return "/workspace?setup=manual";
  const readiness = setupReadiness(value, details);
  const pending = manualSetupSteps.find(
    (task) => task.id !== "review" && !readiness.valid[task.id],
  );
  return `/onboarding?step=${pending?.id ?? "review"}`;
}

export function completeManualOnboarding(value: ManualSetup, details: OnboardingBusinessDetails) {
  if (!value.onboardingCompleted && !setupReadiness(value, details).ready)
    return { ok: false as const, value, destination: manualOnboardingDestination(value, details) };
  return {
    ok: true as const,
    value: { ...value, onboardingCompleted: true, step: "review" as const },
    destination: "/workspace?setup=manual",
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
