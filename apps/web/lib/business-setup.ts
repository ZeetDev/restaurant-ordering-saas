import { z } from "zod";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessTypes } from "../data/static/business-locales.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { emptyBusinessMenuDetails } from "../data/static/business-setup.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { menuCategoryGroups } from "../data/static/menu-categories.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessOptionGroupsSchema } from "./business-menu-options.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBusinessOptionGroups } from "./business-menu-options.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { parseBusinessPrice, validateBusinessLocale } from "./business-money.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPhoneError, restaurantPhoneNumber } from "./restaurant-phone.ts";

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

export const maxMenuExtraPhotos = 3;
export const maxMenuPhotos = maxMenuExtraPhotos + 1;
export const maxMenuPhotoCharacters = 720000;

export function menuItemPhotos({
  image,
  galleryImages,
}: Pick<SetupMenuDetails, "image" | "galleryImages">) {
  return image ? [image, ...galleryImages] : galleryImages;
}

const menuPhotoSchema = z
  .string()
  .max(maxMenuPhotoCharacters)
  .refine(
    (value) =>
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) ||
      /^\/images\/[a-zA-Z0-9/_-]+\.(png|jpg|jpeg|webp)$/.test(value),
    "Choose a PNG, JPEG or WebP image.",
  );

export const setupMenuDetailsSchema = z
  .object({
    shortDescription: z.string().max(90).default(""),
    fullDescription: z.string().max(240).default(""),
    image: z.literal("").or(menuPhotoSchema).default(""),
    galleryImages: z.array(menuPhotoSchema).max(maxMenuExtraPhotos).default([]),
    dietaryLabel: z
      .enum(["Vegetarian", "Vegan", "Non-vegetarian", "Not specified"])
      .default("Not specified"),
    spiceLabel: z.enum(["Mild", "Medium", "Hot", "Not specified"]).default("Not specified"),
    customerLabel: z.string().max(30).default(""),
    categories: z
      .array(z.string().trim().min(1).max(60))
      .max(5)
      .refine(
        (categories) =>
          new Set(categories.map((category) => category.toLowerCase())).size === categories.length,
        "Each category must be unique.",
      )
      .default([]),
    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(8)
      .refine(
        (tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length,
        "Each tag must be unique.",
      )
      .default([]),
    available: z.boolean().default(true),
    visible: z.boolean().default(true),
    allowInstructions: z.boolean().default(true),
    optionGroups: businessOptionGroupsSchema.default([]),
  })
  .strict()
  .refine(
    ({ image, galleryImages }) =>
      image.length + galleryImages.reduce((size, photo) => size + photo.length, 0) <=
      maxMenuPhotoCharacters,
    {
      path: ["galleryImages"],
      message: "These photos are too large together. Try smaller images.",
    },
  );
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

const presetMenuCategories = new Set<string>([
  "Uncategorized",
  "Other",
  ...Object.values(menuCategoryGroups).flat(),
]);

export function isCustomMenuCategory(category: string) {
  return !!category && !presetMenuCategories.has(category);
}

export const menuCategoryChangeSchema = z
  .object({
    order: z.array(z.string().trim().min(1).max(60)).max(1200),
    from: z.string().min(1).max(60).optional(),
    to: z.string().trim().min(1).max(60).nullable().optional(),
  })
  .strict()
  .refine(
    ({ order, from, to }) =>
      new Set(order).size === order.length && (from === undefined) === (to === undefined),
  );
export type MenuCategoryChange = z.infer<typeof menuCategoryChangeSchema>;

export function changeMenuCategory<T extends BusinessMenuDraft | BusinessMenuItem>(
  item: T,
  { from, to }: MenuCategoryChange,
): T {
  if (!from || (item.category !== from && !item.details.categories.includes(from))) return item;
  const category = item.category === from ? (to ?? "Uncategorized") : item.category;
  const categories = item.details.categories.flatMap((entry) =>
    entry === from ? (to ? [to] : []) : [entry],
  );
  const seen = new Set<string>();
  return {
    ...item,
    category,
    details: {
      ...item.details,
      categories: [category, ...categories]
        .filter((entry) => {
          const key = entry.toLowerCase();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 5),
    },
  };
}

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
  menuCategoryOrder?: string[];
  tables: BusinessTable[];
  step: "restaurant" | "menu" | "tables" | "review";
  completed: boolean;
  draft: BusinessSetupDraft;
};
export type BusinessSetupCommand =
  | { type: "profile"; profile: BusinessProfile }
  | { type: "menuSave"; id: string; draft: BusinessMenuDraft }
  | { type: "menuRemove"; id: string }
  | { type: "menuCategories"; change: MenuCategoryChange }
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
  z.object({ type: z.literal("menuCategories"), change: menuCategoryChangeSchema }).strict(),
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
  if (!restaurantPhoneNumber(value.phone, value.country))
    errors.phone = restaurantPhoneError(value.country);
  return errors;
}

export function validateBusinessMenu(draft: BusinessMenuDraft, currency: string) {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length > 80)
    errors.name = "Enter an item name using 1–80 characters.";
  if (!draft.category.trim() || draft.category.trim().length > 60)
    errors.category = "Enter a category using 1–60 characters.";
  const details = setupMenuDetailsSchema.safeParse(draft.details);
  const hasVariantPrice =
    details.success && details.data.optionGroups.some((group) => group.priceMode === "replace");
  if (!hasVariantPrice && parseBusinessPrice(draft.price, currency) === null)
    errors.price = `Enter a price greater than zero, up to 100,000 ${currency || "in your currency"}.`;
  if (!details.success)
    for (const issue of details.error.issues)
      errors[
        issue.path[0] === "tags" || issue.path[0] === "galleryImages"
          ? issue.path[0]
          : issue.path.join("-") || "details"
      ] = issue.message;
  else Object.assign(errors, validateBusinessOptionGroups(details.data.optionGroups, currency));
  return errors;
}

export function parseBusinessTableNumber(value: string) {
  const number = Number(value);
  return /^\d+$/.test(value) && number >= 1 && number <= 9999 ? number : null;
}

export function parseBusinessTableCapacity(value: string) {
  const capacity = Number(value);
  return /^\d+$/.test(value) && capacity >= 1 && capacity <= 100 ? capacity : null;
}

/** Maps each repeated row index to its number, keeping the first occurrence. */
export function duplicateBusinessTableNumbers(rows: readonly BusinessTableDraft[]) {
  const numbers = new Set<number>();
  const duplicates = new Map<number, number>();
  for (const [index, row] of rows.entries()) {
    const number = parseBusinessTableNumber(row.number);
    if (number === null) continue;
    if (numbers.has(number)) duplicates.set(index, number);
    numbers.add(number);
  }
  return duplicates;
}

export function availableBusinessTableNumbers(rows: readonly BusinessTableDraft[], count: number) {
  const used = new Set(rows.map((row) => Number(row.number)));
  let number = 1;
  return Array.from({ length: count }, () => {
    while (used.has(number)) number++;
    return String(number++);
  });
}

export function fixBusinessTableNumbers(rows: BusinessTableDraft[]) {
  const duplicates = duplicateBusinessTableNumbers(rows);
  if (!duplicates.size) return rows;
  const replacements = availableBusinessTableNumbers(rows, duplicates.size);
  let replacement = 0;
  return rows.map((row, index) =>
    duplicates.has(index) ? { ...row, number: replacements[replacement++]! } : row,
  );
}

export function validateBusinessTables(rows: BusinessTableDraft[]) {
  const errors: Record<string, string> = {};
  const duplicates = duplicateBusinessTableNumbers(rows);
  const ids = new Set<string>();
  if (rows.length > 100) errors.tables = "Add up to 100 tables.";
  for (const [index, row] of rows.entries()) {
    if (parseBusinessTableNumber(row.number) === null)
      errors[`table-${index}-number`] = "Use a table number from 1–9999.";
    else if (duplicates.has(index))
      errors[`table-${index}-number`] = "This table number is already in use.";
    if (parseBusinessTableCapacity(row.seats) === null)
      errors[`table-${index}-seats`] = "Use a capacity from 1–100 guests.";
    if (!row.id || ids.has(row.id))
      errors[`table-${index}-number`] =
        "This table identity is repeated. Remove the row and add it again.";
    ids.add(row.id);
  }
  return errors;
}

export function normalizedBusinessProfile(value: BusinessProfile): BusinessProfile {
  const profile = Object.fromEntries(
    Object.entries(value).map(([key, text]) => [key, text.trim()]),
  ) as BusinessProfile;
  return {
    ...profile,
    phone: restaurantPhoneNumber(profile.phone, profile.country) ?? profile.phone,
  };
}
