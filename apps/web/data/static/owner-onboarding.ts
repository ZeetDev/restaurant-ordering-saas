import type { AdminStaffDraft } from "./admin-staff";
import type { BusinessSetupStep } from "./business-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as businessSetup from "./business-setup.ts";

export const ownerSetupSteps = businessSetup.businessSetupSteps;
/** Team remains a supported saved command for older previews, outside primary onboarding. */
export type OwnerSetupStep = BusinessSetupStep | "team";
export const emptyOwnerRestaurant = {
  ...businessSetup.emptyBusinessProfile,
  country: "IN",
  currency: "INR",
  businessType: "restaurant",
  outlet: "Main Outlet",
};
export const emptyOwnerMenuItem = businessSetup.emptyBusinessMenuDraft;
export const emptyOwnerTables = { count: "", seats: "4" };
export const emptyOwnerStaff: AdminStaffDraft = {
  id: "",
  name: "",
  contact: "",
  role: "floor",
  outlet: "main-outlet",
  active: true,
};
