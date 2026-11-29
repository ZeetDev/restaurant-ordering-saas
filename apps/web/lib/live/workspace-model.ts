import { z } from "zod";

// @ts-expect-error Native Node tests load TypeScript source directly.
import * as businessLocales from "../../data/static/business-locales.ts";
import type { SetupMenuDetails } from "../business-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { setupMenuDetailsSchema } from "../business-setup.ts";

const { businessCountries, businessCurrencies, businessTypes } = businessLocales;

export const workspaceVersionSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(0).max(2147483647));
const boundedText = (length: number) => z.string().trim().min(1).max(length);

export const restaurantProfileSchema = z.object({
  name: boundedText(80),
  outlet: boundedText(80),
  phone: boundedText(40).refine(
    (value) => /^\+?[\d\s().-]+$/.test(value) && /^\d{8,15}$/.test(value.replace(/\D/g, "")),
    "Enter a phone number with 8–15 digits.",
  ),
  address: boundedText(240),
});

/** Store money as integer paise; reject exponent notation and excess precision. */
export function parseMenuPriceMinor(value: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole = "", fraction = ""] = value.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minor) && minor >= 1 && minor <= 10000000 ? minor : null;
}

export const liveMenuItemInputSchema = z.object({
  id: z.string().uuid(),
  name: boundedText(80),
  category: boundedText(60),
  price: z
    .string()
    .refine(
      (value) => parseMenuPriceMinor(value) !== null,
      "Enter ₹0.01–₹100,000 with up to two decimal places.",
    ),
});
export const liveTablesInputSchema = z.object({
  count: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100)),
  seats: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(30)),
});

const roleSchema = z.enum(["owner", "manager", "floor", "kitchen", "cashier"]);
const responsibilitiesSchema = z.array(z.enum(["kitchen", "floor", "cashier"]));
export const liveRestaurantRowSchema = z.object({
  id: z.string().uuid(),
  owner_user_id: z.string().uuid(),
  name: z.string().max(80),
  outlet: boundedText(80),
  phone: z.string().max(40),
  address: z.string().max(240),
  country_code: z
    .string()
    .refine((value) => businessCountries.some((entry) => entry.value === value))
    .default("IN"),
  currency_code: z
    .string()
    .refine((value) => businessCurrencies.some((entry) => entry.value === value))
    .default("INR"),
  business_type: z
    .string()
    .refine((value) => businessTypes.some((entry) => entry.value === value))
    .default("restaurant"),
  owner_name: z.string().max(80).default(""),
  contact_email: z.string().max(120).default(""),
  onboarding_step: z.enum(["restaurant", "menu", "tables", "review"]).default("restaurant"),
  setup_draft: z.record(z.string(), z.unknown()).default({}),
  menu_category_order: z.array(boundedText(60)).default([]),
  version: z.number().int().nonnegative(),
  setup_completed_at: z.string().nullable(),
  ordering_enabled: z.literal(false),
});
export const liveMemberRowSchema = z.object({
  restaurant_id: z.string().uuid(),
  user_id: z.string().uuid(),
  name: boundedText(80),
  email: z.string().email(),
  role: roleSchema,
  responsibilities: responsibilitiesSchema,
  active: z.boolean(),
});
export const liveMenuRowSchema = z.object({
  id: z.string().uuid(),
  restaurant_id: z.string().uuid(),
  name: boundedText(80),
  category: boundedText(60),
  price_minor: z.number().int().min(1).max(1000000000),
  details: setupMenuDetailsSchema.default(() => setupMenuDetailsSchema.parse({})),
});
export const liveTableRowSchema = z.object({
  id: z.string().uuid(),
  restaurant_id: z.string().uuid(),
  number: z.number().int().min(1).max(9999),
  seats: z.number().int().min(1).max(100),
});

export type LiveMember = {
  id: string;
  name: string;
  email: string;
  role: z.infer<typeof roleSchema>;
  responsibilities: z.infer<typeof responsibilitiesSchema>;
  active: boolean;
};
export type LiveWorkspace = {
  restaurant: {
    id: string;
    name: string;
    outlet: string;
    phone: string;
    address: string;
    country: string;
    currency: string;
    businessType: string;
    ownerName: string;
    email: string;
    onboardingStep: "restaurant" | "menu" | "tables" | "review";
    setupDraft: Record<string, unknown>;
    menuCategoryOrder?: string[];
    version: number;
    setupCompletedAt: string | null;
    orderingEnabled: false;
  };
  member: LiveMember;
  menu: {
    id: string;
    name: string;
    category: string;
    price: number;
    priceMinor: number;
    details: SetupMenuDetails;
  }[];
  tables: { id: string; number: number; seats: number }[];
  team: LiveMember[];
};

export function liveMemberFromRow(row: z.infer<typeof liveMemberRowSchema>): LiveMember {
  return {
    id: row.user_id,
    name: row.name,
    email: row.email,
    role: row.role,
    responsibilities: row.responsibilities,
    active: row.active,
  };
}

export function schemaFieldErrors(error: z.ZodError) {
  return Object.fromEntries(
    error.issues.map((issue) => [String(issue.path[0] ?? "form"), issue.message]),
  );
}

/** Never surface SQL detail, account records, or implementation errors to the browser. */
export function workspaceErrorMessage(code?: string) {
  if (code === "40001")
    return "Your workspace changed in another tab. Refresh and review the latest details before saving.";
  if (code === "42501")
    return "Your account does not have permission to change this restaurant. Sign in again or ask the owner for help.";
  if (code === "23505")
    return "An item with those details already exists. Review the saved items before adding it again.";
  if (code === "22023" || code === "23514")
    return "Some details could not be saved. Check the highlighted fields and try again.";
  return "We couldn’t save your workspace. Your entered details are preserved; please try again.";
}
