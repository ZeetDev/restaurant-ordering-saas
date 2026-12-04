import type {
  AdminStaffDraft,
  AdminStaffMember,
  AdminStaffRole,
  ServiceResponsibility,
} from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminStaffRoles } from "../data/static/admin-staff.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { effectiveStaffPanels, effectiveStaffResponsibilities } from "./admin-access.ts";

export type { ServiceResponsibility } from "../data/static/admin-staff";

type ServiceMember = Pick<AdminStaffDraft, "role" | "active" | "responsibilities" | "panels"> &
  Pick<Partial<AdminStaffMember>, "accessReady">;

export function canSwitchRolePanels(member: ServiceMember | null | undefined) {
  return (
    !!member &&
    member.active &&
    member.accessReady !== false &&
    effectiveStaffPanels(member).length > 1
  );
}

export function canOpenRolePanel(
  member: ServiceMember | null | undefined,
  panel: "manage" | "kitchen" | "floor" | "cashier",
) {
  if (!member || !member.active || member.accessReady === false) return false;
  return effectiveStaffPanels(member).includes(panel === "manage" ? "manager" : panel);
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
  const responsibilities: ServiceResponsibility[] = enabled
    ? [
        ...new Set([
          ...effectiveStaffResponsibilities({
            role: member.role,
            responsibilities: assigned ?? member.responsibilities,
          }),
          ...effectiveStaffPanels(member).filter((panel) => panel !== "manager"),
        ]),
      ]
    : [];
  return {
    responsibilities,
    kitchen: responsibilities.includes("kitchen"),
    floor: responsibilities.includes("floor"),
    cashier: responsibilities.includes("cashier"),
    manage: canOpenRolePanel(member, "manage"),
    canUseService: responsibilities.length > 0,
  };
}

/** The primary role determines the landing panel; each panel checks current access. */
export function serviceWorkspaceDestination(member: Pick<AdminStaffMember, "id" | "role">) {
  return `${adminStaffRoles.find((role) => role.value === member.role)?.href ?? "/sign-in"}?staff=${encodeURIComponent(member.id)}`;
}
