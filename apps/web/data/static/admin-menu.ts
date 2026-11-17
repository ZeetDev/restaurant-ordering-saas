import type { MenuItem } from "./customer-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { customerMenu } from "./customer-menu.ts";

export type AdminMenuDraft = {
  id: string;
  name: string;
  category: string;
  price: string;
  shortDescription: string;
  fullDescription: string;
  dietaryLabel: MenuItem["dietaryLabel"];
  spiceLabel: MenuItem["spiceLabel"];
  customerLabel: string;
  image: string;
  available: boolean;
  visible: boolean;
  allowInstructions: boolean;
};

export type AdminMenuDraftRecord = {
  draft: AdminMenuDraft;
  revision: number;
  baseRevision: number;
};

export const adminMenuCategories = customerMenu.categories.filter(
  (entry) => entry.id !== "popular",
);
export const adminMenuImages = customerMenu.items.map((item) => ({
  src: item.image,
  label: item.name,
  alt: item.imageAlt,
}));
export const adminMenuLabels = ["", "Bestseller", "Chef’s special", "Spicy"] as const;
export const adminMenuLimits = {
  name: 80,
  shortDescription: 90,
  fullDescription: 240,
  price: 100000,
} as const;

export const emptyAdminMenuDraft: AdminMenuDraft = {
  id: "",
  name: "",
  category: adminMenuCategories[0]!.id,
  price: "",
  shortDescription: "",
  fullDescription: "",
  dietaryLabel: "Vegetarian",
  spiceLabel: "Mild",
  customerLabel: "",
  image: "",
  available: true,
  visible: true,
  allowInstructions: true,
};
