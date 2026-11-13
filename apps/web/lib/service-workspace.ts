import type { AdminStaffDraft, AdminStaffMember, AdminStaffRole } from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminStaffRoles } from "../data/static/admin-staff.ts";
import type { WorkspaceView } from "../data/static/service-workspace";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { effectiveStaffResponsibilities } from "./admin-access.ts";

export type { ServiceResponsibility } from "../data/static/admin-staff";
export type { WorkspaceView } from "../data/static/service-workspace";

type ServiceMember = Pick<AdminStaffDraft, "role" | "active" | "responsibilities"> &
  Pick<Partial<AdminStaffMember>, "accessReady">;

export function defaultResponsibilities(role: AdminStaffRole) {
  return effectiveStaffResponsibilities({ role });
}

/** Assigned responsibilities come from the staff record, never a view preference or URL. */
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

export function defaultWorkspaceView(role: AdminStaffRole): WorkspaceView {
  return role === "owner" || role === "manager" ? "combined" : "dedicated";
}

/** A destination is a presentation choice; the target still checks the current staff record. */
export function serviceWorkspaceDestination(
  member: Pick<AdminStaffMember, "id" | "role">,
  view: WorkspaceView,
) {
  return view === "combined"
    ? `/service?staff=${encodeURIComponent(member.id)}`
    : `${adminStaffRoles.find((role) => role.value === member.role)?.href ?? "/sign-in"}?staff=${encodeURIComponent(member.id)}`;
}

export function serviceWorkspaceScope(audience: {
  environment: "preview" | "live";
  restaurantId: string;
  userId: string;
  role: string;
  outletId?: string;
}) {
  if (!audience.restaurantId.trim() || !audience.userId.trim() || !audience.role.trim())
    throw new Error("Workspace preferences require a restaurant, person, and role.");
  return JSON.stringify([
    audience.environment,
    audience.restaurantId,
    audience.userId,
    audience.role,
    audience.outletId ?? "",
  ]);
}
