import { customerMenu, type MenuItem } from "./customer-menu";

// Design fixtures only. Staff and guests browse the same catalog and availability.
// Replace with the restaurant's authorized menu data for live service.
export type FloorMenuItem = Pick<
  MenuItem,
  | "id"
  | "name"
  | "description"
  | "categoryIds"
  | "tags"
  | "price"
  | "image"
  | "available"
  | "dietaryLabel"
  | "spiceLabel"
>;

export const floorMenuCategories = [{ id: "all", label: "All items" }, ...customerMenu.categories];

export const floorStaffMenu: FloorMenuItem[] = customerMenu.items;
