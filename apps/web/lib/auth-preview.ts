import type { AdminStaffMember } from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { authDemoPassword } from "../data/static/auth.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import * as access from "./admin-access.ts";

const {
  effectiveStaffPanels,
  effectiveStaffResponsibilities,
  staffContactKey,
  validateStaffDraft,
} = access;

export type PreviewAuthLink = {
  token: string;
  staffId: string;
  kind: "invite" | "reset";
  contact: string;
  role: AdminStaffMember["role"];
  outlet: string;
  responsibilities?: AdminStaffMember["responsibilities"];
  panels?: AdminStaffMember["panels"];
  createdAt: number;
  expiresAt: number;
  status: "pending" | "used" | "revoked";
};
export type AuthLinkIssue =
  "missing" | "invalid" | "expired" | "revoked" | "used" | "inactive" | "changed";
export type AuthPreviewState = {
  staff: AdminStaffMember[];
  authLinks: Record<string, PreviewAuthLink>;
};

export function validateAuthContact(contact: string) {
  return validateStaffDraft({
    id: "",
    name: "Preview",
    contact,
    role: "floor",
    outlet: "main-outlet",
    active: true,
  }).contact;
}

export function validateSignIn(contact: string, password: string) {
  const errors: Partial<Record<"contact" | "password", string>> = {};
  const contactError = validateAuthContact(contact);
  if (contactError) errors.contact = contactError;
  if (!password) errors.password = "Enter your password.";
  else if (password.length > 128) errors.password = "Use a password of 128 characters or fewer.";
  return errors;
}

export function validatePasswordSetup(password: string, confirmation: string) {
  const errors: Partial<Record<"password" | "confirmation", string>> = {};
  if (
    password.length < 12 ||
    password.length > 128 ||
    !/[a-z]/i.test(password) ||
    !/\d/.test(password)
  )
    errors.password = "Use 12–128 characters, including a letter and a number.";
  if (!confirmation) errors.confirmation = "Enter your password again.";
  else if (password !== confirmation)
    errors.confirmation = "The passwords don’t match. Enter the same password in both fields.";
  return errors;
}

export function previewSignIn(staff: AdminStaffMember[], contact: string, password: string) {
  if (Object.keys(validateSignIn(contact, password)).length)
    throw new Error("Check the highlighted fields.");
  const member = staff.find((entry) => staffContactKey(entry.contact) === staffContactKey(contact));
  if (!member || password !== authDemoPassword)
    throw new Error(
      "The email, phone or password isn’t correct. Check your details and try again.",
    );
  if (!member.active)
    throw new Error("This account is inactive. Ask your restaurant admin to restore access.");
  if (member.accessReady === false)
    throw new Error(
      "Your account setup isn’t complete. Open the setup link from your restaurant admin first.",
    );
  return member;
}

export function authLinkPath(link: PreviewAuthLink) {
  return `${link.kind === "invite" ? "/accept-invite" : "/reset-password"}?token=${encodeURIComponent(link.token)}`;
}

export function authEntryRoutes(demo = false) {
  return {
    signIn: demo ? "/sign-in?preview=demo" : "/sign-in",
    recovery: demo ? "/forgot-password?preview=demo" : "/forgot-password",
  };
}

export function inspectAuthLink(
  state: AuthPreviewState,
  token: string,
  kind: PreviewAuthLink["kind"],
  at: number,
): { link?: PreviewAuthLink; member?: AdminStaffMember; issue?: AuthLinkIssue } {
  if (!token) return { issue: "missing" };
  const link = Object.values(state.authLinks).find(
    (entry) => entry.token === token && entry.kind === kind,
  );
  if (!link) return { issue: "invalid" };
  const member = state.staff.find((entry) => entry.id === link.staffId);
  if (!member || !member.active) return { link, member, issue: "inactive" };
  if (link.status !== "pending") return { link, member, issue: link.status };
  if (
    staffContactKey(member.contact) !== staffContactKey(link.contact) ||
    member.role !== link.role ||
    member.outlet !== link.outlet ||
    JSON.stringify(effectiveStaffPanels(member)) !== JSON.stringify(effectiveStaffPanels(link)) ||
    JSON.stringify(effectiveStaffResponsibilities(member)) !==
      JSON.stringify(effectiveStaffResponsibilities(link))
  )
    return { link, member, issue: "changed" };
  if (!Number.isFinite(at) || at >= link.expiresAt) return { link, member, issue: "expired" };
  return { link, member };
}

export function generateAuthLink<T extends AuthPreviewState>(
  state: T,
  input: {
    id: string;
    token: string;
    kind: PreviewAuthLink["kind"];
    expectedRevision: number;
    at: number;
  },
) {
  const member = state.staff.find((entry) => entry.id === input.id);
  if (!member || member.revision !== input.expectedRevision)
    throw new Error("This account changed. Review the latest details before generating access.");
  if (!member.active) throw new Error("Activate this account before generating access.");
  if (input.kind !== "invite" && input.kind !== "reset")
    throw new Error("Choose a valid access link type.");
  if (input.kind === "reset" && member.accessReady === false)
    throw new Error("Complete account setup before requesting a password reset.");
  if (
    !/^demo-[a-z0-9-]{16,80}$/i.test(input.token) ||
    Object.values(state.authLinks).some((link) => link.token === input.token)
  )
    throw new Error("This link identity is invalid. Generate a fresh link.");
  if (!Number.isSafeInteger(input.at) || input.at <= 0)
    throw new Error("Check your device’s date and try again.");
  const link: PreviewAuthLink = {
    token: input.token,
    staffId: member.id,
    kind: input.kind,
    contact: member.contact,
    role: member.role,
    outlet: member.outlet,
    responsibilities: effectiveStaffResponsibilities(member),
    ...(member.panels ? { panels: [...member.panels] } : {}),
    createdAt: input.at,
    expiresAt: input.at + (input.kind === "invite" ? 24 * 60 * 60_000 : 30 * 60_000),
    status: "pending",
  };
  return {
    ...state,
    authLinks: { ...state.authLinks, [member.id]: link },
    staff: state.staff.map((entry) =>
      entry.id === member.id
        ? { ...entry, revision: entry.revision + 1, setupRequests: entry.setupRequests + 1 }
        : entry,
    ),
  };
}

export function revokeAuthLink<T extends AuthPreviewState>(
  state: T,
  id: string,
  token: string,
  expectedRevision: number,
) {
  const member = state.staff.find((entry) => entry.id === id);
  const link = state.authLinks[id];
  if (
    !member ||
    member.revision !== expectedRevision ||
    !link ||
    link.token !== token ||
    link.status !== "pending"
  )
    throw new Error("This access link changed. Review the latest link before revoking it.");
  return {
    ...state,
    authLinks: { ...state.authLinks, [id]: { ...link, status: "revoked" as const } },
    staff: state.staff.map((entry) =>
      entry.id === id ? { ...entry, revision: entry.revision + 1 } : entry,
    ),
  };
}

export function completeAuthLink<T extends AuthPreviewState>(
  state: T,
  token: string,
  kind: PreviewAuthLink["kind"],
  at: number,
) {
  const { link, member, issue } = inspectAuthLink(state, token, kind, at);
  if (issue || !link || !member)
    throw new Error("This link is no longer available. Ask for a fresh link and try again.");
  return {
    ...state,
    authLinks: { ...state.authLinks, [member.id]: { ...link, status: "used" as const } },
    staff: state.staff.map((entry) =>
      entry.id === member.id
        ? { ...entry, accessReady: true, revision: entry.revision + 1 }
        : entry,
    ),
  };
}
