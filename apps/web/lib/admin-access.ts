import type {
  AdminStaffDraft,
  AdminStaffMember,
  ServiceResponsibility,
  StaffPanel,
} from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as staffFixtures from "../data/static/admin-staff.ts";
import type { FloorTable } from "../data/static/floor-staff-dashboard";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPhoneError, restaurantPhoneNumber } from "./restaurant-phone.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

const { adminCurrentStaffId, adminStaffOutlet, adminStaffRoles, staffPanels } = staffFixtures;

export function effectiveStaffPanels(
  member: Pick<AdminStaffDraft, "role" | "panels">,
): readonly StaffPanel[] {
  return member.role === "owner" ? staffPanels : (member.panels ?? [member.role]);
}

/** Canonical duties, independent of a person's workspace-layout preference. */
export function effectiveStaffResponsibilities(
  member: Pick<AdminStaffDraft, "role" | "responsibilities">,
): ServiceResponsibility[] {
  const order: ServiceResponsibility[] = ["kitchen", "floor", "cashier"];
  if (member.role === "owner") return order;
  const assigned =
    member.responsibilities ?? (member.role === "manager" ? ["floor", "cashier"] : [member.role]);
  return order.filter((responsibility) => assigned.includes(responsibility));
}

export function staffContactKey(value: string) {
  const clean = value.trim();
  return clean.includes("@") ? clean.toLowerCase() : clean.replace(/[\s()+.-]/g, "");
}

export function validateStaffDraft(
  draft: AdminStaffDraft,
  members: readonly AdminStaffMember[] = [],
  country = "IN",
) {
  const errors: Partial<Record<keyof AdminStaffDraft, string>> = {};
  if (!draft.name.trim() || draft.name.trim().length > 80)
    errors.name = "Enter a name of 1–80 characters.";
  const contact = draft.contact.trim();
  const email = contact.includes("@");
  const number = email ? undefined : restaurantPhoneNumber(contact, country);
  const valid = email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) : !!number;
  const managed = !!draft.username && draft.role !== "owner";
  if (draft.accessEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.accessEmail))
    errors.accessEmail = "Enter a valid optional email address.";
  if (draft.username && !/^[a-z0-9][a-z0-9.-]{2,79}$/.test(draft.username))
    errors.username = "Use a generated staff username.";
  if ((!valid && !(managed && !contact)) || contact.length > 120)
    errors.contact =
      email || !contact ? "Enter a valid email or phone number." : restaurantPhoneError(country);
  else if (
    contact &&
    members.some(
      (member) =>
        member.id !== draft.id &&
        staffContactKey(restaurantPhoneNumber(member.contact, country) ?? member.contact) ===
          staffContactKey(number ?? contact),
    )
  )
    errors.contact = "That email or phone belongs to another account. Edit that person instead.";
  if (!adminStaffRoles.some((role: { value: string }) => role.value === draft.role))
    errors.role = "Choose a primary role.";
  if (draft.outlet !== adminStaffOutlet) errors.outlet = "Choose Main Outlet.";
  if (
    draft.panels !== undefined &&
    (draft.role === "owner" ||
      !Array.isArray(draft.panels) ||
      !draft.panels.includes(draft.role as StaffPanel) ||
      new Set(draft.panels).size !== draft.panels.length ||
      draft.panels.some((panel) => !staffPanels.includes(panel)))
  )
    errors.panels = "Choose panels from the list and include the primary panel.";
  if (draft.responsibilities !== undefined) {
    const duties = draft.responsibilities;
    if (
      !Array.isArray(duties) ||
      duties.length > 3 ||
      new Set(duties).size !== duties.length ||
      duties.some((duty) => !["kitchen", "floor", "cashier"].includes(duty))
    )
      errors.responsibilities = "Choose each service responsibility at most once.";
    else if (
      ["kitchen", "floor", "cashier"].includes(draft.role) &&
      !duties.includes(draft.role as ServiceResponsibility)
    )
      errors.responsibilities = "Keep the primary role’s service responsibility selected.";
    else if (draft.role === "owner" && duties.length !== 3)
      errors.responsibilities = "The Owner keeps all service responsibilities.";
  }
  return errors;
}

export function saveStaffMember(
  members: readonly AdminStaffMember[],
  draft: AdminStaffDraft,
  expectedRevision: number,
  country = "IN",
) {
  const errors = validateStaffDraft(draft, members, country);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  if (!draft.id || draft.id.length > 100)
    throw new Error("The account identity is missing. Reopen the form.");
  const current = members.find((member) => member.id === draft.id);
  if (current?.username && draft.username !== current.username)
    throw new Error("Keep the generated username for this staff member.");
  if ((current?.revision ?? 0) !== expectedRevision)
    throw new Error("This account changed. Load the latest account before saving.");
  if (typeof draft.active !== "boolean") throw new Error("Choose an account status.");
  if (current?.id === adminCurrentStaffId && (!draft.active || draft.role !== "owner"))
    throw new Error("Keep your current Owner account active with the Owner role.");
  if (
    current?.role === "owner" &&
    current.active &&
    (!draft.active || draft.role !== "owner") &&
    !members.some((member) => member.id !== current.id && member.role === "owner" && member.active)
  )
    throw new Error("Keep at least one active Owner account.");
  if (!current && members.length >= 100)
    throw new Error("This preview supports up to 100 staff accounts.");
  const saved: AdminStaffMember = {
    ...draft,
    ...(draft.responsibilities !== undefined
      ? { responsibilities: effectiveStaffResponsibilities(draft) }
      : {}),
    name: draft.name.trim(),
    contact: restaurantPhoneNumber(draft.contact, country) ?? draft.contact.trim(),
    revision: expectedRevision + 1,
    setupRequests: current?.setupRequests ?? 0,
    accessReady: current ? current.accessReady !== false : false,
    passwordRevision: current?.passwordRevision,
    lastActive: current?.lastActive ?? "Not signed in · preview",
  };
  return current
    ? members.map((member) => (member.id === saved.id ? saved : member))
    : [...members, saved];
}

export function tableName(table: Pick<FloorTable, "number" | "name">) {
  return table.name || `Table ${table.number}`;
}

export function tableRemovalIssue(state: RestaurantPreviewState, table: FloorTable) {
  if (table.visitId || table.bill !== "open" || table.guests > 0)
    return "An active visit or unsettled bill prevents deletion. Finish it through Floor Staff and Cashier.";
  if (
    state.orders.some(
      (order) => order.table === table.number && !["Served", "Rejected"].includes(order.status),
    )
  )
    return "Resolve outstanding orders before deleting this table.";
  if (state.requests.some((request) => request.table === table.number && !request.completed))
    return "Complete this table’s open service requests before deleting it.";
  if (
    state.tokens.some(
      (token) =>
        token.table === table.number &&
        !state.cashier.tokenCancellations[token.id] &&
        state.cashier.tokenResults[token.id]?.status !== "sent",
    )
  )
    return "Resolve this table’s waiting counter tokens before deleting it.";
  return "";
}

export function validateTableDetails(name: string, label: string, enabled: boolean) {
  if (
    !name.trim() ||
    name.trim().length > 60 ||
    label.trim().length > 60 ||
    typeof enabled !== "boolean"
  )
    throw new Error(
      "Use a table name of 1–60 characters and an internal label up to 60 characters.",
    );
}

/** Invalid selections remain invalid instead of silently printing every table. */
export function tablePrintSelection(
  table: string | string[] | undefined,
  tables: string | string[] | undefined,
): number[] | undefined {
  const value = tables ?? table;
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !/^\d+(,\d+)*$/.test(value)) return [-1];
  const numbers = [...new Set(value.split(",").map(Number))];
  return numbers.length > 100 || numbers.some((number) => number < 1 || number > 999)
    ? [-1]
    : numbers;
}
