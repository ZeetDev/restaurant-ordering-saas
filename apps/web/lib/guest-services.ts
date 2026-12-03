import { pickerIconsById } from "@workspace/ui/lib/icon-picker-catalog";
import { z } from "zod";

import { guestServiceTemplates } from "../data/static/guest-services";

import { isPreviewImage } from "./admin-image";

export const serviceNoteLimit = 180;
export const minGuestServices = 2;
export const maxGuestServices = 20;
// Keep older drafts readable so owners can reduce their lists without losing entries.
const maxStoredGuestServices = 100;
const legacyServiceIcons = [
  "notifications",
  "restaurant",
  "tune",
  "person",
  "water_drop",
  "note",
  "auto_awesome",
  "room_service",
  "group",
  "chat",
] as const;
export const serviceArtwork = ["staff", "water", "plate", "cutlery", "tissues", "clean"] as const;
export const defaultServicePlaceholder = "Could someone come by our table?";

const serviceIdentity = z.object({
  id: z.string().min(1).max(60),
  name: z.string().trim().min(1).max(60),
  icon: z
    .union([z.enum(legacyServiceIcons), z.string().refine((icon) => pickerIconsById.has(icon))])
    .nullable(),
});
export const guestServiceSchema = serviceIdentity.extend({
  artwork: z.enum(serviceArtwork).nullable(),
  image: z.string().refine(isPreviewImage).optional(),
  placeholder: z.string().trim().min(1).max(serviceNoteLimit),
});

const flatCatalog = z.object({
  enabled: z.boolean(),
  services: z.array(guestServiceSchema).max(maxStoredGuestServices),
});
const categorizedCatalog = z.object({
  enabled: z.boolean(),
  categories: z.array(z.object({ id: z.string(), artwork: z.enum(serviceArtwork).nullable() })),
  services: z.array(serviceIdentity.extend({ categoryId: z.string() })).max(maxStoredGuestServices),
});

export const guestServicesSchema = z.union([
  flatCatalog,
  categorizedCatalog.transform(({ enabled, categories, services }) => ({
    enabled,
    services: services.map(({ categoryId, ...service }) => {
      const template = guestServiceTemplates.find((entry) => entry.id === service.id);
      return {
        ...service,
        artwork:
          template?.artwork ?? categories.find((entry) => entry.id === categoryId)?.artwork ?? null,
        placeholder: template?.placeholder ?? defaultServicePlaceholder,
      };
    }),
  })),
]);

export type GuestService = z.infer<typeof guestServiceSchema>;
export type GuestServices = z.infer<typeof flatCatalog>;
export type ServiceRequestDrafts = Record<string, string>;

export function guestServiceIconPickerValue(icon: GuestService["icon"]) {
  if (!icon || pickerIconsById.has(icon)) return icon;
  const glyph = `material-symbols:${icon.replaceAll("_", "-")}-rounded`;
  return pickerIconsById.get(glyph)?.outlineId ?? null;
}

export function serviceArtworkPath(artwork: NonNullable<GuestService["artwork"]>) {
  return `/images/service/${artwork}.png`;
}

export function describeServiceRequest(service: GuestService, details: string) {
  const message = details.trim();
  return message.length <= serviceNoteLimit ? { label: service.name, message } : null;
}
