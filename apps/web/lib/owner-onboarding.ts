import { z } from "zod";

import type { AdminStaffDraft } from "../data/static/admin-staff";
import type { OwnerSetupStep } from "../data/static/owner-onboarding";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as ownerFixtures from "../data/static/owner-onboarding.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { saveStaffMember, staffContactKey, validateStaffDraft } from "./admin-access.ts";
import type { PreviewAuthLink } from "./auth-preview";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as authPreview from "./auth-preview.ts";

const {
  emptyOwnerMenuItem,
  emptyOwnerRestaurant,
  emptyOwnerStaff,
  emptyOwnerTables,
  ownerSetupSteps,
} = ownerFixtures;
const { completeAuthLink, generateAuthLink, revokeAuthLink, validatePasswordSetup } = authPreview;

const profileSchema = z
  .object({
    name: z.string().max(80),
    outlet: z.string().max(80),
    phone: z.string().max(40),
    address: z.string().max(240),
  })
  .strict();
const menuDraftSchema = z
  .object({ name: z.string().max(80), category: z.string().max(60), price: z.string().max(12) })
  .strict();
const staffDraftSchema = z
  .object({
    id: z.string().max(100),
    name: z.string().max(80),
    contact: z.string().max(120),
    role: z.enum(["owner", "manager", "kitchen", "floor", "cashier"]),
    outlet: z.string().refine((value): boolean => value === "main-outlet"),
    active: z.boolean(),
    responsibilities: z
      .array(z.enum(["kitchen", "floor", "cashier"]))
      .max(3)
      .refine((duties) => new Set(duties).size === duties.length)
      .optional(),
  })
  .strict();
const linkSchema = z
  .object({
    token: z.string(),
    staffId: z.string(),
    kind: z.enum(["invite", "reset"]),
    contact: z.string(),
    role: z.enum(["owner", "manager", "kitchen", "floor", "cashier"]),
    outlet: z.string(),
    responsibilities: z
      .array(z.enum(["kitchen", "floor", "cashier"]))
      .max(3)
      .refine((duties) => new Set(duties).size === duties.length)
      .optional(),
    createdAt: z.number().int(),
    expiresAt: z.number().int(),
    status: z.enum(["pending", "used", "revoked"]),
  })
  .strict();
export const ownerSetupSchema = z
  .object({
    format: z.literal("owner-setup-preview-v1"),
    id: z.string().uuid(),
    revision: z.number().int().nonnegative(),
    owner: z
      .object({ name: z.string().min(1).max(80), email: z.string().email().max(120) })
      .strict(),
    emailStep: z.enum(["pending", "preview-confirmed"]),
    step: z.enum(["restaurant", "menu", "tables", "team", "review"]),
    completed: z.boolean(),
    previewActorId: z.string().uuid().nullable(),
    profile: profileSchema,
    menuDraft: menuDraftSchema,
    tablesDraft: z.object({ count: z.string().max(3), seats: z.string().max(2) }).strict(),
    staffDraft: staffDraftSchema,
    menu: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            name: z.string().min(1).max(80),
            category: z.string().min(1).max(60),
            price: z.number().positive().max(100000),
          })
          .strict(),
      )
      .max(100),
    tables: z
      .array(
        z
          .object({
            number: z.number().int().min(1).max(100),
            seats: z.number().int().min(1).max(30),
          })
          .strict(),
      )
      .max(100),
    staff: z
      .array(
        staffDraftSchema.extend({
          revision: z.number().int().positive(),
          setupRequests: z.number().int().nonnegative(),
          lastActive: z.string(),
          accessReady: z.boolean().optional(),
        }),
      )
      .max(100),
    authLinks: z.record(z.string(), linkSchema),
  })
  .strict();
export type OwnerSetupState = z.infer<typeof ownerSetupSchema>;
export type OwnerRestaurantDraft = z.infer<typeof profileSchema>;
export type OwnerMenuDraft = z.infer<typeof menuDraftSchema>;

/** Preserve setup records created before the UI preview persona field was added. */
export function parseSavedOwnerSetup(value: unknown) {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  const candidate =
    record?.format === "owner-setup-preview-v1" && !("previewActorId" in record)
      ? { ...record, previewActorId: record.id }
      : value;
  return ownerSetupSchema.safeParse(candidate);
}

export function validateOwnerSignup(
  name: string,
  email: string,
  password: string,
  confirmation: string,
) {
  const errors: Record<string, string> = {};
  if (!name.trim() || name.trim().length > 80)
    errors.name = "Enter your name using 1–80 characters.";
  if (!z.string().email().max(120).safeParse(email.trim()).success)
    errors.email = "Enter a valid email address.";
  return { ...errors, ...validatePasswordSetup(password, confirmation) };
}
export function validateOwnerRestaurant(value: OwnerRestaurantDraft) {
  const errors: Record<string, string> = {};
  if (!value.name.trim() || value.name.trim().length > 80)
    errors.name = "Enter a restaurant name using 1–80 characters.";
  if (!value.outlet.trim() || value.outlet.trim().length > 80)
    errors.outlet = "Enter an outlet name using 1–80 characters.";
  if (
    !/^\+?[\d\s().-]+$/.test(value.phone.trim()) ||
    !/^\d{8,15}$/.test(value.phone.replace(/\D/g, ""))
  )
    errors.phone = "Enter a restaurant phone number with 8–15 digits.";
  if (!value.address.trim() || value.address.trim().length > 240)
    errors.address = "Enter the restaurant address using 1–240 characters.";
  return errors;
}
export function validateOwnerMenu(value: OwnerMenuDraft) {
  const errors: Record<string, string> = {};
  if (!value.name.trim() || value.name.trim().length > 80)
    errors.name = "Enter an item name using 1–80 characters.";
  if (!value.category.trim() || value.category.trim().length > 60)
    errors.category = "Enter a category using 1–60 characters.";
  if (
    !/^\d+(\.\d{1,2})?$/.test(value.price) ||
    Number(value.price) <= 0 ||
    Number(value.price) > 100000
  )
    errors.price = "Enter a price from ₹0.01 to ₹100,000, with up to two decimal places.";
  return errors;
}
export function validateOwnerTables(value: { count: string; seats: string }) {
  const errors: Record<string, string> = {};
  if (!/^\d+$/.test(value.count) || Number(value.count) < 1 || Number(value.count) > 100)
    errors.count = "Enter a whole number of tables from 1–100.";
  if (!/^\d+$/.test(value.seats) || Number(value.seats) < 1 || Number(value.seats) > 30)
    errors.seats = "Enter a whole number of seats from 1–30.";
  return errors;
}
export function createOwnerSetup(id: string, name: string, email: string): OwnerSetupState {
  return ownerSetupSchema.parse({
    format: "owner-setup-preview-v1",
    id,
    revision: 0,
    owner: { name: name.trim(), email: email.trim().toLowerCase() },
    emailStep: "pending",
    step: "restaurant",
    completed: false,
    previewActorId: id,
    profile: { ...emptyOwnerRestaurant },
    menuDraft: { ...emptyOwnerMenuItem },
    tablesDraft: { ...emptyOwnerTables },
    staffDraft: { ...emptyOwnerStaff },
    menu: [],
    tables: [],
    authLinks: {},
    staff: [
      {
        id,
        name: name.trim(),
        contact: email.trim().toLowerCase(),
        role: "owner",
        outlet: "main-outlet",
        active: true,
        revision: 1,
        setupRequests: 0,
        lastActive: "Owner setup · preview",
        accessReady: true,
      },
    ],
  });
}
export function ownerDestination(state: OwnerSetupState | null) {
  if (!state) return "/sign-up";
  if (state.emailStep !== "preview-confirmed") return "/verify-email";
  return state.completed ? "/workspace" : `/onboarding?step=${state.step}`;
}
export function ownerStep(state: OwnerSetupState, requested: string): OwnerSetupStep {
  if (Object.keys(validateOwnerRestaurant(state.profile)).length) return "restaurant";
  return ownerSetupSteps.some((step) => step.id === requested)
    ? (requested as OwnerSetupStep)
    : state.step;
}
export type OwnerSetupCommand =
  | { type: "emailPreviewConfirmed" }
  | { type: "profileDraft"; patch: Partial<OwnerRestaurantDraft> }
  | { type: "menuDraft"; patch: Partial<OwnerMenuDraft> }
  | { type: "tablesDraft"; patch: Partial<OwnerSetupState["tablesDraft"]> }
  | { type: "staffDraft"; patch: Partial<AdminStaffDraft> }
  | { type: "continue"; from: OwnerSetupStep; skip?: boolean }
  | { type: "menuAdd"; id: string }
  | { type: "menuRemove"; id: string }
  | { type: "tablesSave" }
  | { type: "staffAdd"; id: string }
  | { type: "staffRemove"; id: string }
  | { type: "complete" }
  | { type: "previewActor"; id: string | null }
  | {
      type: "authLinkGenerate";
      id: string;
      token: string;
      kind: PreviewAuthLink["kind"];
      expectedRevision: number;
      at: number;
    }
  | { type: "authLinkRevoke"; id: string; token: string; expectedRevision: number }
  | { type: "authLinkComplete"; token: string; kind: PreviewAuthLink["kind"]; at: number };

function requireValid(errors: Record<string, string | undefined>) {
  const issue = Object.values(errors).find(Boolean);
  if (issue) throw new Error(issue);
}

export function applyOwnerSetup(
  state: OwnerSetupState,
  command: OwnerSetupCommand,
): OwnerSetupState {
  const publicRecovery = command.type === "authLinkGenerate" && command.kind === "reset";
  if (
    command.type !== "previewActor" &&
    command.type !== "authLinkComplete" &&
    !publicRecovery &&
    state.previewActorId !== state.id
  )
    throw new Error("Return to the Owner preview to change restaurant setup or team access.");
  let next = { ...state };
  if (command.type === "emailPreviewConfirmed") next.emailStep = "preview-confirmed";
  else if (command.type === "previewActor") {
    if (
      command.id &&
      !state.staff.some(
        (member) => member.id === command.id && member.active && member.accessReady !== false,
      )
    )
      throw new Error("Complete account setup before opening this preview.");
    next.previewActorId = command.id;
  } else if (state.emailStep !== "preview-confirmed")
    throw new Error("Complete the email-verification preview before setting up the restaurant.");
  else if (command.type === "profileDraft") next.profile = { ...state.profile, ...command.patch };
  else if (command.type === "menuDraft") next.menuDraft = { ...state.menuDraft, ...command.patch };
  else if (command.type === "tablesDraft")
    next.tablesDraft = { ...state.tablesDraft, ...command.patch };
  else if (command.type === "staffDraft")
    next.staffDraft = { ...state.staffDraft, ...command.patch };
  else if (command.type === "menuAdd") {
    requireValid(validateOwnerMenu(state.menuDraft));
    if (
      state.menu.some(
        (entry) => entry.name.toLowerCase() === state.menuDraft.name.trim().toLowerCase(),
      )
    )
      throw new Error("That menu item already exists. Use a different name.");
    if (state.menu.length >= 100) throw new Error("This setup supports up to 100 menu items.");
    next.menu = [
      ...state.menu,
      {
        id: command.id,
        name: state.menuDraft.name.trim(),
        category: state.menuDraft.category.trim(),
        price: Number(state.menuDraft.price),
      },
    ];
    next.menuDraft = { ...emptyOwnerMenuItem, category: state.menuDraft.category };
  } else if (command.type === "menuRemove")
    next.menu = state.menu.filter((item) => item.id !== command.id);
  else if (command.type === "tablesSave") {
    requireValid(validateOwnerTables(state.tablesDraft));
    next.tables = Array.from({ length: Number(state.tablesDraft.count) }, (_, index) => ({
      number: index + 1,
      seats: Number(state.tablesDraft.seats),
    }));
  } else if (command.type === "staffAdd") {
    requireValid(validateStaffDraft(state.staffDraft, state.staff));
    if (state.staffDraft.role === "owner")
      throw new Error("The owner account is already set up. Choose a staff role.");
    next.staff = saveStaffMember(state.staff, { ...state.staffDraft, id: command.id }, 0);
    next.staffDraft = { ...emptyOwnerStaff };
  } else if (command.type === "staffRemove") {
    if (command.id === state.id) throw new Error("Keep your Owner account in the workspace.");
    next.staff = state.staff.filter((member) => member.id !== command.id);
    next.authLinks = Object.fromEntries(
      Object.entries(state.authLinks).filter(([id]) => id !== command.id),
    );
  } else if (command.type === "continue") {
    if (!ownerSetupSteps.some((step) => step.id === command.from))
      throw new Error("Choose a valid setup step.");
    requireValid(validateOwnerRestaurant(state.profile));
    if (
      !command.skip &&
      command.from === "menu" &&
      (state.menuDraft.name.trim() || state.menuDraft.price.trim())
    )
      throw new Error(
        "Add the item above before continuing, or choose Do this later to keep it as a draft.",
      );
    if (
      !command.skip &&
      command.from === "team" &&
      (state.staffDraft.name.trim() || state.staffDraft.contact.trim())
    )
      throw new Error(
        "Add the team member above before continuing, or choose Do this later to keep the draft.",
      );
    if (!command.skip && command.from === "menu" && !state.menu.length)
      throw new Error("Add a menu item, or choose to do this later.");
    if (!command.skip && command.from === "tables" && !state.tables.length)
      throw new Error("Save your tables, or choose to do this later.");
    const index = ownerSetupSteps.findIndex((step) => step.id === command.from);
    next.step = ownerSetupSteps[Math.min(index + 1, ownerSetupSteps.length - 1)]!.id;
  } else if (command.type === "complete") {
    requireValid(validateOwnerRestaurant(state.profile));
    next.completed = true;
    next.step = "review";
  } else if (command.type === "authLinkGenerate") next = generateAuthLink(state, command);
  else if (command.type === "authLinkRevoke")
    next = revokeAuthLink(state, command.id, command.token, command.expectedRevision);
  else if (command.type === "authLinkComplete")
    next = completeAuthLink(state, command.token, command.kind, command.at);
  return ownerSetupSchema.parse({ ...next, revision: state.revision + 1 });
}

export function ownerContactMatches(state: OwnerSetupState, contact: string) {
  return state.staff.find((member) => staffContactKey(member.contact) === staffContactKey(contact));
}
