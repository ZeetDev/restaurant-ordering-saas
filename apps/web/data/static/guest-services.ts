import type { GuestService, GuestServices } from "../../lib/guest-services";

export const guestServiceTemplates: readonly GuestService[] = [
  {
    id: "staff",
    name: "Call waiter",
    icon: "notifications",
    artwork: "staff",
    placeholder: "Could someone come by our table?",
  },
  {
    id: "water",
    name: "Water refill",
    icon: "water_drop",
    artwork: "water",
    placeholder: "Two glasses of water, please",
  },
  {
    id: "plate",
    name: "Extra plates",
    icon: "restaurant",
    artwork: "plate",
    placeholder: "Three extra plates, please",
  },
  {
    id: "cutlery",
    name: "Cutlery",
    icon: "restaurant",
    artwork: "cutlery",
    placeholder: "2 spoons and 1 fork",
  },
  {
    id: "tissues",
    name: "Tissues",
    icon: "note",
    artwork: "tissues",
    placeholder: "A pack of tissues, please",
  },
  {
    id: "clean",
    name: "Clear the table",
    icon: "auto_awesome",
    artwork: "clean",
    placeholder: "Please clear the empty plates",
  },
  {
    id: "fan",
    name: "Turn on the fan",
    icon: "tune",
    artwork: null,
    placeholder: "Could you turn on the fan?",
  },
  {
    id: "ac",
    name: "Adjust AC",
    icon: "tune",
    artwork: null,
    placeholder: "A little cooler, please",
  },
  {
    id: "other",
    name: "Other help",
    icon: "chat",
    artwork: null,
    placeholder: "Could you bring a high chair?",
  },
];

export function guestServiceDefaults(ids: readonly string[] = []): GuestServices {
  return {
    enabled: ids.length > 0,
    services: guestServiceTemplates.filter((item) => ids.includes(item.id)),
  };
}
