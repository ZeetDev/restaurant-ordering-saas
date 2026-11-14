import type { AdminStaffDraft, AdminStaffMember, AdminStaffRole } from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminStaffRoles } from "../data/static/admin-staff.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { effectiveStaffResponsibilities } from "./admin-access.ts";

export type { ServiceResponsibility } from "../data/static/admin-staff";

type ServiceMember = Pick<AdminStaffDraft, "role" | "active" | "responsibilities"> &
  Pick<Partial<AdminStaffMember>, "accessReady">;

/** Only the main Owner account may move between role panels. */
export function canSwitchRolePanels(member: ServiceMember | null | undefined) {
  return !!member && member.role === "owner" && member.active && member.accessReady !== false;
}

/** Extra service duties never grant entry to another role's panel. */
export function canOpenRolePanel(
  member: ServiceMember | null | undefined,
  panel: "manage" | "kitchen" | "floor" | "cashier",
) {
  if (!member || !member.active || member.accessReady === false) return false;
  if (canSwitchRolePanels(member)) return true;
  return panel === "manage" ? member.role === "manager" : member.role === panel;
}

export function defaultResponsibilities(role: AdminStaffRole) {
  return effectiveStaffResponsibilities({ role });
}

/** Assigned responsibilities come from the staff record, never a URL. */
export function serviceAccess(
  member: ServiceMember | null | undefined,
  assigned?: AdminStaffDraft["responsibilities"],
) {
  const enabled = !!member && member.active && member.accessReady !== false;
  const responsibilities = enabled
    ? effectiveStaffResponsibilities({
        role: member.role,
        responsibilities: assigned ?? member.responsibilities,
      })
    : [];
  return {
    responsibilities,
    kitchen: responsibilities.includes("kitchen"),
    floor: responsibilities.includes("floor"),
    cashier: responsibilities.includes("cashier"),
    manage: enabled && (member.role === "owner" || member.role === "manager"),
    canUseService: responsibilities.length > 0,
  };
}

/** The primary role determines the landing panel; each panel checks current access. */
export function serviceWorkspaceDestination(member: Pick<AdminStaffMember, "id" | "role">) {
  return `${adminStaffRoles.find((role) => role.value === member.role)?.href ?? "/sign-in"}?staff=${encodeURIComponent(member.id)}`;
}
