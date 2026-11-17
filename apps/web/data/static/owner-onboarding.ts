import type { AdminStaffDraft } from "./admin-staff";

export const ownerSetupSteps = [
  {
    id: "restaurant",
    label: "Restaurant",
    title: "Let’s make it your restaurant",
    description: "Add the details your team and guests will recognize.",
  },
  {
    id: "menu",
    label: "Menu",
    title: "Start with your first menu item",
    description: "Add a dish and its price. You can keep building your menu later.",
  },
  {
    id: "tables",
    label: "Tables",
    title: "Set a place for your guests",
    description: "Add your tables so each QR code can belong to the right place.",
  },
  {
    id: "team",
    label: "Team",
    title: "Bring your team on board",
    description:
      "Add individual staff accounts and choose what each person can access. This step is optional.",
  },
  {
    id: "review",
    label: "Review",
    title: "Your restaurant, taking shape",
    description:
      "Review your setup before opening your workspace. You can edit these details at any time.",
  },
] as const;
export type OwnerSetupStep = (typeof ownerSetupSteps)[number]["id"];
export const emptyOwnerRestaurant = { name: "", outlet: "Main Outlet", phone: "", address: "" };
export const emptyOwnerMenuItem = { name: "", category: "", price: "" };
export const emptyOwnerTables = { count: "", seats: "4" };
export const emptyOwnerStaff: AdminStaffDraft = {
  id: "",
  name: "",
  contact: "",
  role: "floor",
  outlet: "main-outlet",
  active: true,
};
