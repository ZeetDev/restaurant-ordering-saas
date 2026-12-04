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
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBusinessLocale } from "./business-money.ts";
import type {
  BusinessMenuDraft,
  BusinessProfile,
  BusinessTableDraft,
  MenuCategoryChange,
} from "./business-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as businessSetup from "./business-setup.ts";

const {
  emptyOwnerMenuItem,
  emptyOwnerRestaurant,
  emptyOwnerStaff,
  emptyOwnerTables,
  ownerSetupSteps,
} = ownerFixtures;
const { completeAuthLink, generateAuthLink, revokeAuthLink, validatePasswordSetup } = authPreview;

const profileSchema = businessSetup.businessProfileDraftSchema;
const menuDraftSchema = businessSetup.businessMenuDraftSchema;
const tableDraftSchema = z
  .object({
    id: z.string().min(1).max(100),
    number: z.string().max(4),
    seats: z.string().max(3),
  })
  .strict();
const tableSchema = z
  .object({
    id: z.string().min(1).max(100),
    number: z.number().int().min(1).max(9999),
    seats: z.number().int().min(1).max(100),
  })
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
    menuCategoryOrder: z.array(z.string().min(1).max(60)).max(1200).default([]),
    menuEditingId: z.string().uuid().nullable().default(null),
    tablesDraft: z.object({ count: z.string().max(3), seats: z.string().max(3) }).strict(),
    tableRowsDraft: z.array(tableDraftSchema).max(100).default([]),
    staffDraft: staffDraftSchema,
    menu: z.array(businessSetup.businessMenuItemSchema).max(100),
    tables: z.array(tableSchema).max(100),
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

/** Expand saved v1 records without changing identity, staff access, drafts or progress. */
export function parseSavedOwnerSetup(value: unknown) {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  if (record?.format !== "owner-setup-preview-v1") return ownerSetupSchema.safeParse(value);
  const owner =
    record.owner && typeof record.owner === "object" && !Array.isArray(record.owner)
      ? (record.owner as Record<string, unknown>)
      : {};
  const profile =
    record.profile && typeof record.profile === "object" && !Array.isArray(record.profile)
      ? { ...emptyOwnerRestaurant, ownerName: owner.name, email: owner.email, ...record.profile }
      : record.profile;
  const tables = Array.isArray(record.tables)
    ? record.tables.map((entry: unknown) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
        const row = entry as Record<string, unknown>;
        return { id: `table-${String(row.number)}`, ...row };
      })
    : record.tables;
  const tableRowsDraft =
    "tableRowsDraft" in record
      ? record.tableRowsDraft
      : Array.isArray(tables)
        ? tables.map((entry: unknown) => {
            if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
            const row = entry as Record<string, unknown>;
            return { id: row.id, number: String(row.number), seats: String(row.seats) };
          })
        : [];
  return ownerSetupSchema.safeParse({
    ...record,
    previewActorId: "previewActorId" in record ? record.previewActorId : record.id,
    step: record.step === "team" ? "review" : record.step,
    profile,
    tables,
    tableRowsDraft,
  });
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
export function validateOwnerRestaurant(value: BusinessProfile) {
  return businessSetup.validateBusinessProfile(value);
}
export function validateOwnerMenu(value: OwnerMenuDraft, currency = "INR") {
  const parsed = menuDraftSchema.safeParse(value);
  if (!parsed.success)
    return Object.fromEntries(
      parsed.error.issues.map((issue) => [String(issue.path[0] ?? "menu"), issue.message]),
    );
  return businessSetup.validateBusinessMenu(parsed.data, currency);
}
export function validateOwnerTables(value: { count: string; seats: string }) {
  const errors: Record<string, string> = {};
  if (!/^\d+$/.test(value.count) || Number(value.count) < 1 || Number(value.count) > 100)
    errors.count = "Enter a whole number of tables from 1–100.";
  if (!/^\d+$/.test(value.seats) || Number(value.seats) < 1 || Number(value.seats) > 30)
    errors.seats = "Enter a whole number of seats from 1–30.";
  return errors;
}
export function createOwnerSetup(
  id: string,
  name: string,
  email: string,
  locale?: { country: string; currency: string },
): OwnerSetupState {
  if (locale) requireValid(validateBusinessLocale(locale.country, locale.currency));
  return ownerSetupSchema.parse({
    format: "owner-setup-preview-v1",
    id,
    revision: 0,
    owner: { name: name.trim(), email: email.trim().toLowerCase() },
    emailStep: "pending",
    step: "restaurant",
    completed: false,
    previewActorId: id,
    profile: {
      ...emptyOwnerRestaurant,
      ownerName: name.trim(),
      email: email.trim().toLowerCase(),
      ...(locale ? { ...locale, businessType: "" } : {}),
    },
    menuDraft: { ...emptyOwnerMenuItem },
    tablesDraft: { ...emptyOwnerTables },
    tableRowsDraft: [],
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
  return state.completed
    ? "/workspace"
    : `/onboarding?step=${state.step === "team" ? "review" : state.step}`;
}
export function ownerStep(state: OwnerSetupState, requested: string): OwnerSetupStep {
  if (Object.keys(validateOwnerRestaurant(state.profile)).length) return "restaurant";
  if (requested === "team") return "review";
  return ownerSetupSteps.some((step) => step.id === requested)
    ? (requested as OwnerSetupStep)
    : state.step === "team"
      ? "review"
      : state.step;
}
export type OwnerSetupCommand =
  | { type: "emailPreviewConfirmed" }
  | { type: "profileDraft"; patch: Partial<OwnerRestaurantDraft> }
  | { type: "menuDraft"; patch: Partial<OwnerMenuDraft> }
  | { type: "menuEditing"; id: string | null }
  | { type: "tablesDraft"; patch: Partial<OwnerSetupState["tablesDraft"]> }
  | { type: "staffDraft"; patch: Partial<AdminStaffDraft> }
  | { type: "continue"; from: OwnerSetupStep; skip?: boolean }
  | { type: "setupProgress"; step: Exclude<OwnerSetupStep, "team"> }
  | { type: "menuAdd"; id: string }
  | { type: "menuSave"; id: string; draft: BusinessMenuDraft }
  | { type: "menuRemove"; id: string }
  | { type: "menuCategories"; change: MenuCategoryChange }
  | { type: "tablesSave" }
  | { type: "tableRowsDraft"; rows: BusinessTableDraft[] }
  | { type: "tableRowsSave"; rows: BusinessTableDraft[] }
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
  else if (command.type === "profileDraft") {
    if (
      state.menu.length &&
      command.patch.currency !== undefined &&
      command.patch.currency !== state.profile.currency
    )
      throw new Error(
        "Remove saved menu items before changing currency. Existing prices cannot be converted automatically.",
      );
    next.profile = { ...state.profile, ...command.patch };
  } else if (command.type === "menuDraft")
    next.menuDraft = { ...state.menuDraft, ...command.patch };
  else if (command.type === "menuEditing") {
    if (command.id !== null && !state.menu.some((item) => item.id === command.id))
      throw new Error("Choose a saved menu item to edit.");
    next.menuEditingId = command.id;
  } else if (command.type === "tablesDraft")
    next.tablesDraft = { ...state.tablesDraft, ...command.patch };
  else if (command.type === "tableRowsDraft") next.tableRowsDraft = command.rows;
  else if (command.type === "tableRowsSave") {
    requireValid(businessSetup.validateBusinessTables(command.rows));
    next.tables = command.rows.map((row) => ({
      id: row.id,
      number: Number(row.number),
      seats: Number(row.seats),
    }));
    next.tableRowsDraft = command.rows;
  } else if (command.type === "staffDraft")
    next.staffDraft = { ...state.staffDraft, ...command.patch };
  else if (command.type === "menuAdd" || command.type === "menuSave") {
    const draft = menuDraftSchema.parse(
      command.type === "menuSave" ? command.draft : state.menuDraft,
    );
    requireValid(validateOwnerMenu(draft, state.profile.currency));
    if (
      state.menu.some(
        (entry) =>
          entry.id !== command.id && entry.name.toLowerCase() === draft.name.trim().toLowerCase(),
      )
    )
      throw new Error("That menu item already exists. Use a different name.");
    const existing = state.menu.some((item) => item.id === command.id);
    if (command.type === "menuAdd" && existing)
      throw new Error("That menu item already exists. Edit its saved details instead.");
    if (!existing && state.menu.length >= 100)
      throw new Error("This setup supports up to 100 menu items.");
    const saved = businessSetup.businessMenuItemSchema.parse({
      id: command.id,
      name: draft.name.trim(),
      category: draft.category.trim(),
      price: Number(draft.price),
      details: draft.details,
    });
    next.menu = existing
      ? state.menu.map((item) => (item.id === command.id ? saved : item))
      : [...state.menu, saved];
    next.menuDraft = menuDraftSchema.parse({ ...emptyOwnerMenuItem, category: draft.category });
    next.menuEditingId = null;
  } else if (command.type === "menuCategories") {
    next.menuCategoryOrder = command.change.order;
    next.menu = state.menu.map((item) => businessSetup.changeMenuCategory(item, command.change));
    next.menuDraft = businessSetup.changeMenuCategory(state.menuDraft, command.change);
  } else if (command.type === "menuRemove") {
    next.menu = state.menu.filter((item) => item.id !== command.id);
    if (state.menuEditingId === command.id) {
      next.menuEditingId = null;
      next.menuDraft = menuDraftSchema.parse(emptyOwnerMenuItem);
    }
  } else if (command.type === "tablesSave") {
    requireValid(validateOwnerTables(state.tablesDraft));
    next.tables = Array.from({ length: Number(state.tablesDraft.count) }, (_, index) => ({
      id: state.tables.find((table) => table.number === index + 1)?.id ?? `table-${index + 1}`,
      number: index + 1,
      seats: Number(state.tablesDraft.seats),
    }));
    next.tableRowsDraft = next.tables.map((row) => ({
      id: row.id,
      number: String(row.number),
      seats: String(row.seats),
    }));
  } else if (command.type === "staffAdd") {
    requireValid(validateStaffDraft(state.staffDraft, state.staff, state.profile.country));
    if (state.staffDraft.role === "owner")
      throw new Error("The owner account is already set up. Choose a staff role.");
    next.staff = saveStaffMember(
      state.staff,
      { ...state.staffDraft, id: command.id },
      0,
      state.profile.country,
    );
    next.staffDraft = { ...emptyOwnerStaff };
  } else if (command.type === "staffRemove") {
    if (command.id === state.id) throw new Error("Keep your Owner account in the workspace.");
    next.staff = state.staff.filter((member) => member.id !== command.id);
    next.authLinks = Object.fromEntries(
      Object.entries(state.authLinks).filter(([id]) => id !== command.id),
    );
  } else if (command.type === "setupProgress") {
    if (!ownerSetupSteps.some((step) => step.id === command.step))
      throw new Error("Choose a valid setup step.");
    if (command.step !== "restaurant") requireValid(validateOwnerRestaurant(state.profile));
    next.step = command.step;
  } else if (command.type === "continue") {
    if (command.from !== "team" && !ownerSetupSteps.some((step) => step.id === command.from))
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
    next.step =
      command.from === "team"
        ? "review"
        : ownerSetupSteps[Math.min(index + 1, ownerSetupSteps.length - 1)]!.id;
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
