import { customerMenu, type MenuItem } from "./customer-menu";

// Design fixtures only. Staff and guests browse the same catalog and availability.
// Replace with the restaurant's authorized menu data for live service.
export type FloorMenuItem = MenuItem;

export const floorStaffMenu: FloorMenuItem[] = customerMenu.items;
