import { z } from "zod";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessTypes } from "../data/static/business-locales.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { isPreviewImage } from "./admin-image.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBusinessLocale } from "./business-money.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPhoneError, restaurantPhoneNumber } from "./restaurant-phone.ts";

const brandColorSchema = z.string().regex(/^#[0-9A-F]{6}$/);

const brandingLogoSchema = z
  .object({
    image: z.string().refine(isPreviewImage),
    colors: z.array(brandColorSchema).max(6),
  })
  .strict();

const restaurantBrandingSchema = z
  .object({
    fullLogo: brandingLogoSchema.nullable(),
    iconLogo: brandingLogoSchema.nullable(),
    color: brandColorSchema,
    reviewed: z.boolean(),
  })
  .strict();
export type RestaurantBranding = z.infer<typeof restaurantBrandingSchema>;

const legacyBrandingSchema = z
  .object({
    logoType: z.enum(["full", "icon"]),
    logo: brandingLogoSchema.nullable(),
    color: brandColorSchema,
    reviewed: z.boolean(),
  })
  .strict()
  .transform(({ logoType, logo, color }): RestaurantBranding => ({
    fullLogo: logoType === "full" ? logo : null,
    iconLogo: logoType === "icon" ? logo : null,
    color,
    reviewed: false,
  }));

export function hasRequiredBrandingLogos(branding?: RestaurantBranding) {
  return !!(branding?.fullLogo && branding.iconLogo);
}

export const onboardingBusinessDetailsSchema = z
  .object({
    country: z.string().max(2).default(""),
    currency: z.string().max(3).default(""),
    email: z.string().max(120).default(""),
    name: z.string().max(80),
    businessType: z.string().max(30),
    address: z.string().max(240),
    phone: z.string().max(40),
    // Accept earlier three-number drafts without discarding entered numbers.
    additionalPhones: z.preprocess(
      (input) =>
        Array.isArray(input)
          ? input
              .map((contact, index) =>
                typeof contact === "string"
                  ? { id: `legacy-${index}`, label: "", phone: contact }
                  : contact,
              )
              .filter(
                (contact, index) =>
                  index < 2 ||
                  (typeof contact?.label === "string" && contact.label.trim()) ||
                  (typeof contact?.phone === "string" && contact.phone.trim()) ||
                  contact == null,
              )
          : input,
      z
        .array(
          z
            .object({
              id: z.string().min(1).max(80),
              label: z.string().max(50),
              phone: z.string().max(40),
            })
            .strict(),
        )
        .max(3),
    ),
    whatsapp: z.string().max(40),
    primaryIsWhatsapp: z.boolean().default(true),
    ownerName: z.string().max(80),
    ownerEmail: z.string().max(120),
    branding: z.union([restaurantBrandingSchema, legacyBrandingSchema]).optional(),
  })
  .strict();
export type OnboardingBusinessDetails = z.infer<typeof onboardingBusinessDetailsSchema>;
export function normalizeOnboardingPhones(value: OnboardingBusinessDetails) {
  const normalize = (phone: string) => restaurantPhoneNumber(phone, value.country) ?? phone;
  return {
    ...value,
    phone: normalize(value.phone),
    whatsapp: normalize(value.whatsapp),
    additionalPhones: value.additionalPhones.map((contact) => ({
      ...contact,
      phone: normalize(contact.phone),
    })),
  };
}

export function onboardingWhatsapp(value: OnboardingBusinessDetails) {
  return value.primaryIsWhatsapp ? value.phone : value.whatsapp;
}

export type OnboardingDetailsStep = "restaurant" | "contact";
export type OnboardingProfileStep = OnboardingDetailsStep | "branding";

export function validateOnboardingBusinessDetails(
  value: OnboardingBusinessDetails,
  step?: OnboardingDetailsStep,
) {
  const errors: Record<string, string> = {
    ...validateBusinessLocale(value.country, value.currency),
  };
  if (!value.name.trim() || value.name.trim().length > 80)
    errors.name = "Enter your restaurant name (up to 80 characters).";
  if (!businessTypes.some((type) => type.value === value.businessType))
    errors.businessType = "Choose your business type from the list.";
  if (!value.address.trim() || value.address.trim().length > 240)
    errors.address = "Enter your restaurant address (up to 240 characters).";
  if (!value.phone.trim()) errors.phone = "Enter your restaurant phone number.";
  if (value.email.trim() && !z.string().email().max(120).safeParse(value.email.trim()).success)
    errors.email = "Enter a valid email address or leave this blank.";
  if (value.additionalPhones.length > 2)
    errors.additionalPhone2 = "Keep at most two extra contacts. Delete this contact to continue.";
  value.additionalPhones.forEach((contact, index) => {
    if (contact.label.trim().length > 50)
      errors[`contactLabel${index}`] = "Use up to 50 characters for the name.";
    if (contact.phone.trim() && !contact.label.trim())
      errors[`contactLabel${index}`] = "Enter a name for this contact.";
    if (contact.label.trim() && !contact.phone.trim())
      errors[`additionalPhone${index}`] = "Enter this contact’s phone number.";
  });
  const seen = new Set<string>();
  for (const [key, phone] of [
    ["phone", value.phone],
    ["whatsapp", value.primaryIsWhatsapp ? "" : value.whatsapp],
    ...value.additionalPhones.map((contact, i) => [`additionalPhone${i}`, contact.phone]),
  ] as [string, string][]) {
    if (!phone.trim()) continue;
    const number = restaurantPhoneNumber(phone, value.country);
    if (!number) errors[key] = restaurantPhoneError(value.country);
    else if (key !== "whatsapp") {
      if (seen.has(number)) errors[key] = "This phone number is already added.";
      seen.add(number);
    }
  }
  if (!step) return errors;
  const restaurantFields = ["country", "currency", "name", "businessType", "address"];
  return Object.fromEntries(
    Object.entries(errors).filter(([key]) =>
      step === "restaurant" ? restaurantFields.includes(key) : !restaurantFields.includes(key),
    ),
  );
}
