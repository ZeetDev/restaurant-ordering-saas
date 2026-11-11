import type { AdminMenuDraft } from "../data/static/admin-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as adminMenuFixtures from "../data/static/admin-menu.ts";
import type { MenuItem } from "../data/static/customer-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { customerMenu } from "../data/static/customer-menu.ts";
import type { KitchenMenuItem, KitchenMenuState } from "../data/static/kitchen-menu";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { isPreviewImage } from "./admin-image.ts";

const {
  adminMenuCategories,
  adminMenuImages,
  adminMenuLabels,
  adminMenuLimits,
  emptyAdminMenuDraft,
} = adminMenuFixtures;

export type AdminMenuErrors = Partial<
  Record<"name" | "category" | "price" | "shortDescription" | "fullDescription" | "image", string>
>;

export function adminDraftForItem(item: KitchenMenuItem): AdminMenuDraft {
  const detail = item.detail ?? customerMenu.items.find((entry) => entry.id === item.id);
  return {
    ...emptyAdminMenuDraft,
    id: item.id,
    name: item.name,
    category: item.category,
    price: String(item.price),
    shortDescription: detail?.description.slice(0, adminMenuLimits.shortDescription) ?? "",
    fullDescription: detail?.fullDescription ?? "",
    dietaryLabel: detail?.dietaryLabel ?? "Vegetarian",
    spiceLabel: detail?.spiceLabel ?? "Mild",
    customerLabel: detail?.customerLabel ?? "",
    image: detail?.image ?? "",
    available: item.available,
    visible: detail?.visible !== false,
    allowInstructions: detail?.allowInstructions !== false,
  };
}

export function validateAdminMenuDraft(
  draft: AdminMenuDraft,
  categories = adminMenuCategories,
): AdminMenuErrors {
  const errors: AdminMenuErrors = {};
  if (!draft.name.trim() || draft.name.trim().length > adminMenuLimits.name)
    errors.name = "Enter an item name of 1–80 characters.";
  if (!categories.some((entry) => entry.id === draft.category))
    errors.category = "Choose a menu category.";
  if (
    !/^\d+$/.test(draft.price.trim()) ||
    Number(draft.price) <= 0 ||
    Number(draft.price) > adminMenuLimits.price
  )
    errors.price = "Enter a whole-rupee price from ₹1 to ₹1,00,000.";
  if (draft.shortDescription.length > adminMenuLimits.shortDescription)
    errors.shortDescription = "Keep the short description within 90 characters.";
  if (draft.fullDescription.length > adminMenuLimits.fullDescription)
    errors.fullDescription = "Keep the full description within 240 characters.";
  if (
    draft.image &&
    !isPreviewImage(draft.image) &&
    !adminMenuImages.some((entry) => entry.src === draft.image)
  )
    errors.image = "Choose a photo from the preview library.";
  return errors;
}

/** In this prototype an item without a photo uses a text-only customer card. */
export function publishAdminMenuItem(
  state: KitchenMenuState,
  draft: AdminMenuDraft,
  categories = adminMenuCategories,
): KitchenMenuState {
  const errors = validateAdminMenuDraft(draft, categories);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  if (
    !draft.id ||
    !["Vegetarian", "Non-vegetarian"].includes(draft.dietaryLabel) ||
    !["Mild", "Medium", "Hot"].includes(draft.spiceLabel) ||
    !adminMenuLabels.some((label) => label === draft.customerLabel)
  )
    throw new Error("Review this item’s food type, spice level and customer label.");
  if (
    state.items.some(
      (item) =>
        item.id !== draft.id &&
        item.name.trim().toLocaleLowerCase("en-IN") ===
          draft.name.trim().toLocaleLowerCase("en-IN"),
    )
  )
    throw new Error("Another menu item has this name. Use a different name.");
  const previous = state.items.find((item) => item.id === draft.id);
  const image = adminMenuImages.find((entry) => entry.src === draft.image);
  const original = previous?.detail ?? customerMenu.items.find((item) => item.id === draft.id);
  const detail: MenuItem = {
    ...original,
    id: draft.id,
    name: draft.name.trim(),
    description: draft.shortDescription.trim(),
    fullDescription: draft.fullDescription.trim(),
    price: Number(draft.price),
    image: image?.src ?? draft.image,
    imageAlt: image?.alt ?? (draft.image ? draft.name.trim() : ""),
    images: original?.image === draft.image ? original?.images : undefined,
    categoryIds: [
      ...(original?.categoryIds.includes("popular") ? ["popular"] : []),
      draft.category,
    ],
    tags: original?.tags ?? [],
    dietaryLabel: draft.dietaryLabel,
    spiceLabel: draft.spiceLabel,
    customerLabel: draft.customerLabel,
    visible: draft.visible,
    allowInstructions: draft.allowInstructions,
    available: draft.available,
  };
  const item: KitchenMenuItem = {
    id: draft.id,
    name: detail.name,
    category: draft.category,
    price: detail.price,
    available: draft.available,
    revision: (previous?.revision ?? 0) + 1,
    detail,
  };
  return {
    ...state,
    sequence: state.sequence + 1,
    items: previous
      ? state.items.map((entry) => (entry.id === item.id ? item : entry))
      : [...state.items, item],
    changes: [
      {
        id: `publish:${state.sequence + 1}:${item.id}`,
        itemId: item.id,
        name: item.name,
        available: item.available,
        when: "Just now",
      },
      ...state.changes,
    ].slice(0, 12),
  };
}

export function isAdminMenuItemVisible(
  item: KitchenMenuItem,
  categories?: readonly { id: string; visible: boolean }[],
) {
  return (
    item.detail?.visible !== false &&
    (!categories ||
      categories.some((category) => category.id === item.category && category.visible))
  );
}

export function filterAdminMenu(
  items: readonly KitchenMenuItem[],
  category: string,
  search: string,
  status: string,
  categories?: readonly { id: string; visible: boolean }[],
) {
  const query = search.trim().toLocaleLowerCase("en-IN");
  return items.filter(
    (item) =>
      (category === "all" || item.category === category) &&
      (!query ||
        `${item.name} ${item.detail?.description ?? ""}`
          .toLocaleLowerCase("en-IN")
          .includes(query)) &&
      (status === "all" ||
        (status === "available"
          ? item.available && isAdminMenuItemVisible(item, categories)
          : status === "hidden"
            ? !isAdminMenuItemVisible(item, categories)
            : !item.available)),
  );
}
