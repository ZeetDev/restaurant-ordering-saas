import type { AdminStaffDraft, AdminStaffMember, AdminStaffRole } from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminStaffRoles } from "../data/static/admin-staff.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { effectiveStaffResponsibilities } from "./admin-access.ts";

export type { ServiceResponsibility } from "../data/static/admin-staff";

type ServiceMember = Pick<AdminStaffDraft, "role" | "active" | "responsibilities"> &
  Pick<Partial<AdminStaffMember>, "accessReady">;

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
