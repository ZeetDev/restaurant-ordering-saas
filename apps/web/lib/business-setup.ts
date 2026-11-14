import { z } from "zod";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessTypes } from "../data/static/business-locales.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { emptyBusinessMenuDetails } from "../data/static/business-setup.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { currencyDigits, parseBusinessPrice, validateBusinessLocale } from "./business-money.ts";

export const businessProfileDraftSchema = z
  .object({
    country: z.string().max(2),
    currency: z.string().max(3),
    businessType: z.string().max(30),
    name: z.string().max(80),
    outlet: z.string().max(80),
    ownerName: z.string().max(80),
    email: z.string().max(120),
    phone: z.string().max(40),
    address: z.string().max(240),
  })
  .strict();
export type BusinessProfile = z.infer<typeof businessProfileDraftSchema>;

const choiceSchema = z
  .object({ id: z.string().min(1).max(100), label: z.string().max(60), price: z.string().max(16) })
  .strict();
export const setupMenuDetailsSchema = z
  .object({
    shortDescription: z.string().max(90).default(""),
    fullDescription: z.string().max(240).default(""),
    image: z
      .string()
      .max(720000)
      .refine(
        (value) =>
          !value ||
          /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) ||
          /^\/images\/[a-zA-Z0-9/_-]+\.(png|jpg|jpeg|webp)$/.test(value),
        "Choose a PNG, JPEG or WebP image.",
      )
      .default(""),
    dietaryLabel: z
      .enum(["Vegetarian", "Vegan", "Non-vegetarian", "Not specified"])
      .default("Vegetarian"),
    spiceLabel: z.enum(["Mild", "Medium", "Hot", "Not specified"]).default("Mild"),
    customerLabel: z.string().max(30).default(""),
    available: z.boolean().default(true),
    visible: z.boolean().default(true),
    allowInstructions: z.boolean().default(true),
    optionGroups: z
      .array(
        z
          .object({
            id: z.string().min(1).max(100),
            name: z.string().max(60),
            required: z.boolean(),
            multiple: z.boolean(),
            choices: z.array(choiceSchema).max(12),
          })
          .strict(),
      )
      .max(8)
      .default([]),
  })
  .strict();
export type SetupMenuDetails = z.infer<typeof setupMenuDetailsSchema>;
export const businessMenuDraftSchema = z
  .object({
    name: z.string().max(80),
    category: z.string().max(60),
    price: z.string().max(16),
    details: setupMenuDetailsSchema.default(emptyBusinessMenuDetails),
  })
  .strict();
export type BusinessMenuDraft = z.infer<typeof businessMenuDraftSchema>;
export const businessMenuItemSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1).max(80),
    category: z.string().min(1).max(60),
    price: z.number().positive().max(100000),
    details: setupMenuDetailsSchema.default(emptyBusinessMenuDetails),
  })
  .strict();
export type BusinessMenuItem = z.infer<typeof businessMenuItemSchema>;
export type BusinessTableDraft = { id: string; number: string; seats: string };
export type BusinessTable = { id: string; number: number; seats: number };

export type BusinessSetupDraft = {
  profile?: BusinessProfile;
  menuDraft?: BusinessMenuDraft;
  menuEditingId?: string | null;
  tableRows?: BusinessTableDraft[];
};
export type BusinessSetupSnapshot = {
  id: string;
  version: number;
  profile: BusinessProfile;
  menu: BusinessMenuItem[];
  tables: BusinessTable[];
  step: "restaurant" | "menu" | "tables" | "review";
  completed: boolean;
  draft: BusinessSetupDraft;
};
export type BusinessSetupCommand =
  | { type: "profile"; profile: BusinessProfile }
  | { type: "menuSave"; id: string; draft: BusinessMenuDraft }
  | { type: "menuRemove"; id: string }
  | { type: "tables"; rows: BusinessTableDraft[] }
  | { type: "progress"; step: BusinessSetupSnapshot["step"]; draft: BusinessSetupDraft }
  | { type: "complete" };

export const setupTableDraftSchema = z
  .object({ id: z.string().uuid(), number: z.string().max(4), seats: z.string().max(3) })
  .strict();
export const businessSetupDraftSchema = z
  .object({
    profile: businessProfileDraftSchema.optional(),
    menuDraft: businessMenuDraftSchema.optional(),
    menuEditingId: z.string().uuid().nullable().optional(),
    tableRows: z.array(setupTableDraftSchema).max(100).optional(),
  })
  .strict();
export const businessSetupCommandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("profile"), profile: businessProfileDraftSchema }).strict(),
  z
    .object({ type: z.literal("menuSave"), id: z.string().uuid(), draft: businessMenuDraftSchema })
    .strict(),
  z.object({ type: z.literal("menuRemove"), id: z.string().uuid() }).strict(),
  z.object({ type: z.literal("tables"), rows: z.array(setupTableDraftSchema).max(100) }).strict(),
  z
    .object({
      type: z.literal("progress"),
      step: z.enum(["restaurant", "menu", "tables", "review"]),
      draft: businessSetupDraftSchema,
    })
    .strict(),
  z.object({ type: z.literal("complete") }).strict(),
]);

export function validateBusinessProfile(value: BusinessProfile) {
  const errors: Record<string, string> = {
    ...validateBusinessLocale(value.country, value.currency),
  };
  if (!businessTypes.some((type) => type.value === value.businessType))
    errors.businessType = "Choose your type of food business.";
  for (const [key, label, max] of [
    ["name", "business name", 80],
    ["outlet", "outlet name", 80],
    ["ownerName", "owner name", 80],
    ["address", "address or usual location", 240],
  ] as const) {
    if (!value[key]?.trim() || value[key].trim().length > max)
      errors[key] = `Enter your ${label} using 1–${max} characters.`;
  }
  if (!z.string().email().max(120).safeParse(value.email?.trim()).success)
    errors.email = "Enter a valid business contact email.";
  if (
    !/^\+?[\d\s().-]+$/.test(value.phone?.trim() ?? "") ||
    !/^\d{8,15}$/.test(value.phone?.replace(/\D/g, "") ?? "")
  )
    errors.phone = "Enter a phone number with country code and 8–15 digits.";
  return errors;
}

export function validateBusinessMenu(draft: BusinessMenuDraft, currency: string) {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length > 80)
    errors.name = "Enter an item name using 1–80 characters.";
  if (!draft.category.trim() || draft.category.trim().length > 60)
    errors.category = "Enter a category using 1–60 characters.";
  if (parseBusinessPrice(draft.price, currency) === null)
    errors.price = `Enter a price greater than zero, up to 100,000 ${currency || "in your currency"}.`;
  const details = setupMenuDetailsSchema.safeParse(draft.details);
  if (!details.success)
    for (const issue of details.error.issues)
      errors[issue.path.join("-") || "details"] = issue.message;
  const groupNames = new Set<string>();
  const ids = new Set<string>();
  for (const [index, group] of draft.details.optionGroups.entries()) {
    const key = `group-${index}`;
    if (!group.name.trim() || groupNames.has(group.name.trim().toLowerCase()))
      errors[`${key}-name`] = "Use a unique name for this option group.";
    groupNames.add(group.name.trim().toLowerCase());
    if (ids.has(group.id))
      errors[`${key}-name`] = "This group identity is repeated. Remove it and add it again.";
    ids.add(group.id);
    if (!group.choices.length)
      errors[`${key}-name`] = "Add at least one choice or remove this group.";
    const labels = new Set<string>();
    for (const [choiceIndex, choice] of group.choices.entries()) {
      const field = `${key}-choice-${choiceIndex}`;
      if (!choice.label.trim() || labels.has(choice.label.trim().toLowerCase()))
        errors[`${field}-label`] = "Give each choice a unique name.";
      labels.add(choice.label.trim().toLowerCase());
      if (ids.has(choice.id))
        errors[`${field}-label`] = "This choice identity is repeated. Remove it and add it again.";
      ids.add(choice.id);
      if (parseBusinessPrice(choice.price, currency, true) === null)
        errors[`${field}-price`] =
          `Use zero or a positive ${currency} amount with up to ${currencyDigits(currency)} decimal places.`;
    }
  }
  return errors;
}

export function validateBusinessTables(rows: BusinessTableDraft[]) {
  const errors: Record<string, string> = {};
  const numbers = new Set<number>();
  const ids = new Set<string>();
  if (rows.length > 100) errors.tables = "Add up to 100 tables.";
  for (const [index, row] of rows.entries()) {
    const number = Number(row.number);
    if (!/^\d+$/.test(row.number) || number < 1 || number > 9999)
      errors[`table-${index}-number`] = "Use a table number from 1–9999.";
    else if (numbers.has(number))
      errors[`table-${index}-number`] = "This table number is already in use.";
    numbers.add(number);
    if (!/^\d+$/.test(row.seats) || Number(row.seats) < 1 || Number(row.seats) > 100)
      errors[`table-${index}-seats`] = "Use a capacity from 1–100 guests.";
    if (!row.id || ids.has(row.id))
      errors[`table-${index}-number`] =
        "This table identity is repeated. Remove the row and add it again.";
    ids.add(row.id);
  }
  return errors;
}

export function normalizedBusinessProfile(value: BusinessProfile): BusinessProfile {
  return Object.fromEntries(
    Object.entries(value).map(([key, text]) => [key, text.trim()]),
  ) as BusinessProfile;
}
