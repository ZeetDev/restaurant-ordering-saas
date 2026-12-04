import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

import { adminCurrentStaffId, adminStaffOutlet, adminStaffRoles } from "@/data/static/admin-staff";
import { emptyOnboardingBusinessDetails } from "@/data/static/onboarding-business-details";
import { restaurantPreviewSeed } from "@/data/static/restaurant-preview";

import { effectiveStaffPanels } from "./admin-access";
import { inspectAuthLink } from "./auth-preview";
import {
  freshManualSetup,
  manualOnboardingDestination,
  manualSetupSchema,
  validateSetupTeam,
} from "./manual-setup-preview";
import {
  normalizeOnboardingPhones,
  onboardingBusinessDetailsSchema,
} from "./onboarding-business-details";
import {
  applyPreviewCommand,
  type PreviewCommand,
  type RestaurantPreviewState,
} from "./restaurant-preview-model";

const derivePassword = promisify(scrypt);
export const demoSessionLifetime = 60 * 60 * 24 * 14;

type Account = {
  id: string;
  email: string;
  passwordHash: string;
  workspaceId: string;
  staffId: string;
};
type Session = { accountId: string; expiresAt: number };
type Workspace = { state: RestaurantPreviewState; revision: number; applied: string[] };
type DemoData = {
  version: 1;
  accounts: Account[];
  sessions: Record<string, Session>;
  workspaces: Record<string, Workspace>;
};

function dataPath() {
  return join(process.cwd(), ".local-demo");
}

function readDemo(): DemoData {
  let raw: string;
  try {
    raw = readFileSync(join(dataPath(), "data.json"), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { version: 1, accounts: [], sessions: {}, workspaces: {} };
  }
  const data = JSON.parse(raw) as DemoData;
  if (data.version !== 1 || !Array.isArray(data.accounts) || !data.sessions || !data.workspaces)
    throw new Error("The local demo file format is unsupported.");
  return data;
}

/** Synchronous read/modify/replace keeps updates ordered in the local Next server. */
function saveDemo(data: DemoData) {
  const directory = dataPath();
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = join(directory, `${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, JSON.stringify(data, null, 2), { mode: 0o600, flag: "wx" });
    renameSync(temporary, join(directory, "data.json"));
  } finally {
    rmSync(temporary, { force: true });
  }
}

function tokenKey(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function issueSession(data: DemoData, account: Account, previousToken?: string) {
  const now = Date.now();
  for (const [key, session] of Object.entries(data.sessions)) {
    if (session.expiresAt <= now) delete data.sessions[key];
  }
  if (previousToken) delete data.sessions[tokenKey(previousToken)];
  const token = randomBytes(32).toString("hex");
  data.sessions[tokenKey(token)] = {
    accountId: account.id,
    expiresAt: now + demoSessionLifetime * 1000,
  };
  return token;
}

function sessionAccess(data: DemoData, token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
  const session = data.sessions[tokenKey(token)];
  if (!session || session.expiresAt <= Date.now()) return;
  const account = data.accounts.find((entry) => entry.id === session.accountId);
  if (!account) return;
  const workspace = data.workspaces[account.workspaceId];
  if (!workspace) return;
  const member = workspace.state.staff.find((entry) => entry.id === account.staffId);
  if (!member?.active || member.accessReady === false) return;
  return { account, workspace, member };
}

export function localDemoIdentity(token?: string) {
  const access = sessionAccess(readDemo(), token);
  if (!access) return;
  const { account, member } = access;
  return {
    staffId: member.id,
    role: member.role,
    panels: effectiveStaffPanels(member),
    workspaceId: account.workspaceId,
  };
}

function memberDestination(role: (typeof adminStaffRoles)[number]["value"]) {
  return adminStaffRoles.find((entry) => entry.value === role)!.href;
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await derivePassword(password, salt, 64)) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

export async function registerLocalOwner(
  name: string,
  email: string,
  password: string,
  previousToken?: string,
) {
  const passwordHash = await hashPassword(password);
  const data = readDemo();
  if (data.accounts.some((entry) => entry.email === email)) return;

  const workspaceId = randomUUID();
  const account = {
    id: randomUUID(),
    email,
    passwordHash,
    workspaceId,
    staffId: adminCurrentStaffId,
  };
  const state = restaurantPreviewSeed();
  state.localOnboarding.setup = freshManualSetup();
  state.staff = state.staff.flatMap((member) =>
    member.id === adminCurrentStaffId
      ? [{ ...member, name, contact: email, lastActive: "Current local account" }]
      : member.contact.toLowerCase() === email
        ? []
        : [member],
  );
  data.accounts.push(account);
  data.workspaces[workspaceId] = { state, revision: 0, applied: [] };
  const token = issueSession(data, account, previousToken);
  saveDemo(data);
  return { token, destination: "/onboarding" };
}

export async function signInLocalAccount(email: string, password: string, previousToken?: string) {
  const match = readDemo().accounts.find((entry) => entry.email === email);
  const [salt, savedKey] = (match?.passwordHash ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(
    ":",
  );
  const candidate = (await derivePassword(password, salt!, 64)) as Buffer;
  if (!match || !timingSafeEqual(candidate, Buffer.from(savedKey!, "hex"))) return;

  const data = readDemo();
  const account = data.accounts.find(
    (entry) => entry.id === match.id && entry.passwordHash === match.passwordHash,
  );
  if (!account) return;
  const workspace = data.workspaces[account.workspaceId];
  const member = workspace?.state.staff.find((entry) => entry.id === account.staffId);
  if (!workspace) return;
  if (!member?.active || member.accessReady === false) return;
  const { details, setup } = workspace.state.localOnboarding ?? {};
  const destination =
    member.role === "owner" && (setup || details) && !setup?.onboardingCompleted
      ? manualOnboardingDestination(
          setup ?? freshManualSetup(),
          details ?? emptyOnboardingBusinessDetails,
        )
      : memberDestination(member.role);
  const token = issueSession(data, account, previousToken);
  saveDemo(data);
  return { token, destination, role: member.role };
}

export function signOutLocalAccount(token?: string) {
  if (!token) return;
  const data = readDemo();
  const key = tokenKey(token);
  if (!data.sessions[key]) return;
  delete data.sessions[key];
  saveDemo(data);
}

function findLocalLink(data: DemoData, token: string, kind: "invite" | "reset") {
  if (!/^demo-[a-f0-9-]{36}$/i.test(token)) return;
  for (const [workspaceId, workspace] of Object.entries(data.workspaces)) {
    const { member, issue } = inspectAuthLink(workspace.state, token, kind, Date.now());
    if (!issue && member) return { workspaceId, workspace, member };
  }
}

export function localLinkAvailable(token: string, kind: "invite" | "reset") {
  return !!findLocalLink(readDemo(), token, kind);
}

export async function redeemLocalLink(
  token: string,
  kind: "invite" | "reset",
  password: string,
  previousToken?: string,
) {
  const passwordHash = await hashPassword(password);
  const data = readDemo();
  const match = findLocalLink(data, token, kind);
  if (!match) return;
  const { workspaceId, workspace, member } = match;
  const email = member.contact.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  let account = data.accounts.find(
    (entry) => entry.workspaceId === workspaceId && entry.staffId === member.id,
  );
  if (data.accounts.some((entry) => entry.email === email && entry.id !== account?.id)) return;
  if (kind === "reset" ? !account : !!account) return;
  workspace.state = applyPreviewCommand(workspace.state, {
    type: "authLinkComplete",
    token,
    kind,
    at: Date.now(),
  });
  workspace.revision++;
  if (account) {
    account.passwordHash = passwordHash;
    account.email = email;
    for (const [key, session] of Object.entries(data.sessions)) {
      if (session.accountId === account.id) delete data.sessions[key];
    }
  } else {
    account = { id: randomUUID(), email, passwordHash, workspaceId, staffId: member.id };
    data.accounts.push(account);
  }
  const session = issueSession(data, account, previousToken);
  saveDemo(data);
  return { token: session, destination: memberDestination(member.role) };
}

const guestCommands = new Set([
  "order",
  "token",
  "request",
  "requestBill",
  "checkoutPending",
  "checkoutPayment",
]);
const panelCommands = {
  kitchen: new Set(["availability", "kitchenTicket", "resetMenu"]),
  floor: new Set([
    "rows",
    "visitNote",
    "delivery",
    "order",
    "floorDrafts",
    "handoff",
    "startVisit",
    "cancelBill",
  ]),
  cashier: new Set([
    "cashier",
    "cancelToken",
    "cancelBill",
    "closeEmptyVisit",
    "resolveAbandonedCheckout",
  ]),
};

function workspaceView(access: NonNullable<ReturnType<typeof sessionAccess>>) {
  const { account, workspace, member } = access;
  return {
    scope: `${account.workspaceId}:${account.id}:${member.role}`,
    revision: workspace.revision,
    state: member.role === "owner" ? workspace.state : { ...workspace.state, authLinks: {} },
  };
}

export function localWorkspace(token?: string) {
  const access = sessionAccess(readDemo(), token);
  return access && workspaceView(access);
}

export function applyLocalWorkspaceCommand(
  token: string | undefined,
  scope: string,
  id: string,
  command: PreviewCommand,
) {
  const data = readDemo();
  const access = sessionAccess(data, token);
  if (!access || workspaceView(access).scope !== scope) return;
  const { workspace, member } = access;
  const role = member.role;
  const panels = effectiveStaffPanels(member);
  if (workspace.applied.includes(id)) return workspaceView(access);
  if (
    command.type === "rows" &&
    !["tables", "orders", "requests", "history"].includes(command.field)
  )
    throw new Error("Choose a supported restaurant record.");
  if (
    command.type === "authLinkComplete" ||
    command.type === "adminStaffSetup" ||
    (role !== "owner" &&
      !guestCommands.has(command.type) &&
      !panels.some((panel) =>
        panel === "manager"
          ? command.type.startsWith("admin") && command.type !== "adminStaffSave"
          : panelCommands[panel].has(command.type),
      ))
  )
    throw new Error("This action is unavailable for your account.");
  if (command.type === "authLinkGenerate") {
    const targetId = command.id;
    const target = workspace.state.staff.find((entry) => entry.id === targetId);
    if (!target || target.role === "owner" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.contact))
      throw new Error("Add a staff email address before creating a local access link.");
    const exists = data.accounts.some(
      (entry) => entry.workspaceId === access.account.workspaceId && entry.staffId === target.id,
    );
    if (exists === (command.kind === "invite"))
      throw new Error(
        exists
          ? "This staff account already exists. Use a reset link."
          : "Create an invitation first.",
      );
    command = { ...command, at: Date.now() };
  }
  if (command.type === "localOnboardingDetails")
    command = {
      ...command,
      details: normalizeOnboardingPhones(onboardingBusinessDetailsSchema.parse(command.details)),
    };
  if (command.type === "localOnboardingSetup")
    command = { ...command, setup: manualSetupSchema.parse(command.setup) };
  const previous = workspace.state;
  let next = applyPreviewCommand(previous, command);
  if (
    command.type === "localOnboardingSetup" &&
    command.publishTeam &&
    command.setup.onboardingCompleted
  ) {
    const errors = Object.values(validateSetupTeam(command.setup.team));
    if (errors.length) throw new Error(errors[0]);
    for (const person of command.setup.team) {
      const contact = person.email.trim().toLowerCase();
      const existing = next.staff.find((entry) => entry.id === person.id);
      if (existing && existing.contact.toLowerCase() !== contact)
        throw new Error("Update saved staff email addresses in Staff access.");
      if (
        existing?.name === person.name.trim() &&
        JSON.stringify(effectiveStaffPanels(existing)) === JSON.stringify(person.panels)
      )
        continue;
      next = applyPreviewCommand(next, {
        type: "adminStaffSave",
        draft: {
          ...existing,
          id: person.id,
          name: person.name,
          contact,
          role: person.panels[0]!,
          panels: person.panels,
          outlet: adminStaffOutlet,
          active: existing?.active ?? true,
          responsibilities: undefined,
        },
        expectedRevision: existing?.revision ?? 0,
      });
    }
  }
  workspace.state =
    command.type === "reset"
      ? {
          ...next,
          staff: previous.staff,
          authLinks: previous.authLinks,
          localOnboarding: previous.localOnboarding,
        }
      : next;
  workspace.revision++;
  workspace.applied = [...workspace.applied.slice(-4095), id];
  saveDemo(data);
  return workspaceView(access);
}
