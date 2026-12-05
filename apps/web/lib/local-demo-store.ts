import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

import {
  adminCurrentStaffId,
  adminStaffOutlet,
  adminStaffRoles,
  type StaffPanel,
} from "@/data/static/admin-staff";
import { emptyOnboardingBusinessDetails } from "@/data/static/onboarding-business-details";
import { restaurantPreviewSeed } from "@/data/static/restaurant-preview";

import { validateLiveCredentials } from "./auth/validation";
import { effectiveStaffPanels, saveStaffMember } from "./admin-access";
import { inspectAuthLink } from "./auth-preview";
import {
  decryptStaffPassword,
  encryptStaffPassword,
  type StaffPasswordRecord,
} from "./local-staff-password-vault";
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
import {
  type ManagedStaffInput,
  managedStaffInputSchema,
  type StaffSetupReceipt,
  validStaffUsername,
} from "./staff-credentials";
import { sendStaffInvitation, staffEmailConfig } from "./staff-email";

const derivePassword = promisify(scrypt);
export const demoSessionLifetime = 60 * 60 * 24 * 14;

type Account = {
  id: string;
  email: string;
  username?: string;
  lastPanel?: StaffPanel;
  passwordHash: string;
  ownerCredential?: StaffPasswordRecord;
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
  staffCodes?: Record<
    string,
    {
      hash: string;
      expiresAt: number;
      revision: number;
      workspaceId: string;
      staffId: string;
      mode?: "activation" | "generated";
    }
  >;
  attempts?: Record<string, { count: number; until: number }>;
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

function revokeStaffSessions(data: DemoData, workspaceId: string, staffId: string) {
  const accounts = new Set(
    data.accounts
      .filter((account) => account.workspaceId === workspaceId && account.staffId === staffId)
      .map((account) => account.id),
  );
  for (const [key, session] of Object.entries(data.sessions)) {
    if (accounts.has(session.accountId)) delete data.sessions[key];
  }
}

function staffCodeKey(workspaceId: string, staffId: string) {
  return `${workspaceId}:${staffId}`;
}

function attemptAllowed(data: DemoData, purpose: string, username: string) {
  const now = Date.now();
  data.attempts ??= {};
  for (const [key, attempt] of Object.entries(data.attempts)) {
    if (attempt.until <= now) delete data.attempts[key];
  }
  const key = tokenKey(`${purpose}:${username}`);
  const attempt = data.attempts[key] ?? { count: 0, until: now + 15 * 60_000 };
  if (attempt.count >= 10) return false;
  // Bound bogus usernames as well as attempts against a known username.
  const globalKey = tokenKey(`${purpose}:all`);
  const global = data.attempts[globalKey] ?? { count: 0, until: now + 15 * 60_000 };
  if (global.count >= 200) return false;
  data.attempts[key] = { ...attempt, count: attempt.count + 1 };
  data.attempts[globalKey] = { ...global, count: global.count + 1 };
  saveDemo(data);
  return true;
}

function clearAttempts(data: DemoData, purpose: string, username: string) {
  delete data.attempts?.[tokenKey(`${purpose}:${username}`)];
}

function newStaffUsername(data: DemoData, name: string) {
  const base =
    name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")
      .slice(0, 30) || "staff";
  let username: string;
  do {
    username = `${base}.${randomBytes(4).toString("hex")}`;
  } while (
    Object.values(data.workspaces).some(({ state }) =>
      state.staff.some((member) => member.username === username),
    )
  );
  return username;
}

export function manageLocalStaffAccess(
  token: string | undefined,
  input: ManagedStaffInput,
): StaffSetupReceipt {
  const parsed = managedStaffInputSchema.parse(input);
  const data = readDemo();
  const access = sessionAccess(data, token);
  if (!access || access.member.role !== "owner")
    throw new Error("Only the restaurant owner can manage staff access.");
  const { workspace, account } = access;
  const existing = workspace.state.staff.find((member) => member.id === parsed.id);
  if (existing?.role === "owner") throw new Error("Use owner account settings for this account.");
  if (!existing && parsed.action === "revoke") throw new Error("Staff account unavailable.");
  const username = existing?.username ?? newStaffUsername(data, parsed.name);
  const draft = {
    ...existing,
    id: parsed.id,
    name: parsed.name,
    username,
    contact: existing?.contact ?? "",
    accessEmail: parsed.email ?? existing?.accessEmail ?? "",
    activationDelivery: undefined,
    activationExpiresAt: undefined,
    panels: parsed.panels,
    role: parsed.panels[0]!,
    outlet: adminStaffOutlet,
    active: existing?.active ?? true,
    responsibilities: undefined,
  };
  const staff = saveStaffMember(
    workspace.state.staff,
    draft,
    parsed.expectedRevision,
    workspace.state.localOnboarding?.details?.country || "IN",
  );
  const member = staff.find((entry) => entry.id === parsed.id)!;
  if (!member.active && parsed.action === "issue")
    throw new Error("Activate this person before creating staff access.");
  workspace.state = { ...workspace.state, staff };
  const key = staffCodeKey(account.workspaceId, member.id);
  const savedAccount = data.accounts.find(
    (entry) => entry.workspaceId === account.workspaceId && entry.staffId === member.id,
  );
  // Once migrated, this restaurant-managed identity signs in by username.
  if (savedAccount) {
    savedAccount.username = username;
    savedAccount.email = "";
  }
  const link = workspace.state.authLinks[member.id];
  if (link)
    workspace.state.authLinks = {
      ...workspace.state.authLinks,
      [member.id]: { ...link, status: "revoked" },
    };
  delete data.staffCodes?.[key];
  let receipt: StaffSetupReceipt = { username, revision: member.revision };
  if (parsed.action === "issue") {
    if (savedAccount) delete savedAccount.ownerCredential;
    const code = randomBytes(10)
      .toString("hex")
      .toUpperCase()
      .match(/.{1,5}/g)!
      .join("-");
    const expiresAt = Date.now() + 24 * 60 * 60_000;
    data.staffCodes ??= {};
    data.staffCodes[key] = {
      hash: tokenKey(code.replace(/-/g, "")),
      expiresAt,
      workspaceId: account.workspaceId,
      staffId: member.id,
      revision: member.revision,
    };
    member.accessReady = false;
    revokeStaffSessions(data, account.workspaceId, member.id);
    clearAttempts(data, "setup", username);
    receipt = { username, code, expiresAt, revision: member.revision };
  }
  workspace.revision++;
  saveDemo(data);
  return receipt;
}

/** The owner receives a generated password, or staff receive an activation invitation. */
export async function createLocalStaffAccess(
  ownerToken: string | undefined,
  input: ManagedStaffInput,
): Promise<StaffSetupReceipt> {
  const parsed = managedStaffInputSchema.parse(input);
  if (parsed.action === "save" || parsed.action === "revoke")
    return manageLocalStaffAccess(ownerToken, parsed);
  const email = parsed.email?.toLowerCase() ?? "";
  const delivery = email && parsed.action !== "issue-manual" ? "email" : "manual";
  // Validate provider configuration before changing any existing credentials.
  const config = delivery === "email" ? staffEmailConfig() : undefined;
  const staged = manageLocalStaffAccess(ownerToken, { ...parsed, action: "issue" });
  const data = readDemo();
  const access = sessionAccess(data, ownerToken);
  if (!access || access.member.role !== "owner")
    throw new Error("Sign in as the restaurant owner.");
  const key = staffCodeKey(access.account.workspaceId, parsed.id);
  const grant = data.staffCodes?.[key];
  const member = access.workspace.state.staff.find((entry) => entry.id === parsed.id);
  if (!grant || !member) throw new Error("Staff access changed. Try again.");
  const activationToken = randomBytes(32).toString("hex");
  grant.hash = tokenKey(activationToken);
  grant.mode = delivery === "email" ? "activation" : "generated";
  member.activationDelivery = delivery === "email" ? "sending" : undefined;
  member.activationExpiresAt = delivery === "email" ? grant.expiresAt : undefined;
  saveDemo(data);
  if (config) {
    try {
      await sendStaffInvitation(
        config,
        email,
        {
          name: member.name,
          restaurant:
            access.workspace.state.localOnboarding.details?.name ||
            access.workspace.state.adminSetupDrafts.profile.value.name,
          panels: effectiveStaffPanels(member).map(
            (panel) => adminStaffRoles.find((role) => role.value === panel)!.label,
          ),
          activationUrl: `${config.origin}/staff-activate#token=${activationToken}`,
        },
        `staff-invitation/${grant.hash}`,
      );
      const latest = readDemo();
      const current = latest.staffCodes?.[key];
      const saved = latest.workspaces[grant.workspaceId]?.state.staff.find(
        (entry) => entry.id === grant.staffId,
      );
      if (
        !saved ||
        current?.hash !== grant.hash ||
        saved.revision !== grant.revision ||
        !sessionAccess(latest, ownerToken)
      )
        throw new Error("Staff access changed while sending. Review the current staff details.");
      saved.activationDelivery = "sent";
      latest.workspaces[grant.workspaceId]!.revision++;
      saveDemo(latest);
      return {
        username: staged.username,
        revision: saved.revision,
        delivery,
        email,
        expiresAt: grant.expiresAt,
      };
    } catch (cause) {
      const latest = readDemo();
      if (latest.staffCodes?.[key]?.hash === grant.hash) {
        const workspace = latest.workspaces[grant.workspaceId]!;
        const saved = workspace.state.staff.find((entry) => entry.id === grant.staffId)!;
        saved.activationDelivery = "failed";
        workspace.revision++;
        saveDemo(latest);
      }
      throw cause;
    }
  }
  const credentials = await completeGeneratedStaffAccess(
    activationToken,
    "generated",
    undefined,
    ownerToken,
  );
  if (!credentials) throw new Error("Staff access changed. Generate a new password.");
  return {
    username: credentials.username,
    password: credentials.password,
    revision: credentials.revision,
    delivery: "manual",
    passwordRevision: credentials.passwordRevision,
  };
}

async function completeGeneratedStaffAccess(
  activationToken: string,
  mode: "activation" | "generated",
  previousToken?: string,
  ownerToken?: string,
) {
  if (!/^[a-f0-9]{64}$/.test(activationToken)) return;
  const initial = readDemo();
  const hash = tokenKey(activationToken);
  if (!attemptAllowed(initial, "activation", hash)) return;
  const entry = Object.entries(initial.staffCodes ?? {}).find(
    ([, grant]) => grant.hash === hash && grant.mode === mode,
  );
  if (!entry || entry[1].expiresAt <= Date.now()) return;
  const password = `Ts9-${randomBytes(15).toString("base64url")}`;
  const passwordHash = await hashPassword(password);
  const data = readDemo();
  const [key, expected] = entry;
  const grant = data.staffCodes?.[key];
  const workspace = data.workspaces[expected.workspaceId];
  const member = workspace?.state.staff.find((candidate) => candidate.id === expected.staffId);
  if (
    !grant ||
    !workspace ||
    grant.hash !== hash ||
    grant.mode !== mode ||
    grant.expiresAt <= Date.now() ||
    !member?.active ||
    member.role === "owner" ||
    member.revision !== grant.revision ||
    !member.username
  )
    return;
  if (mode === "generated") {
    const owner = sessionAccess(data, ownerToken);
    if (!owner || owner.member.role !== "owner" || owner.account.workspaceId !== grant.workspaceId)
      return;
  }
  let account = data.accounts.find(
    (candidate) => candidate.workspaceId === grant.workspaceId && candidate.staffId === member.id,
  );
  revokeStaffSessions(data, grant.workspaceId, member.id);
  if (account) {
    account.passwordHash = passwordHash;
    account.email = "";
    account.username = member.username;
  } else {
    account = {
      id: randomUUID(),
      email: "",
      username: member.username,
      passwordHash,
      workspaceId: grant.workspaceId,
      staffId: member.id,
    };
    data.accounts.push(account);
  }
  account.ownerCredential = encryptStaffPassword(dataPath(), account, password);
  member.passwordRevision = (member.passwordRevision ?? 0) + 1;
  member.accessReady = true;
  member.activationDelivery = undefined;
  member.activationExpiresAt = undefined;
  member.revision++;
  workspace.revision++;
  delete data.staffCodes![key];
  clearAttempts(data, "sign-in", member.username);
  const session = mode === "activation" ? issueSession(data, account, previousToken) : undefined;
  saveDemo(data);
  return {
    username: member.username,
    password,
    revision: member.revision,
    passwordRevision: member.passwordRevision,
    token: session,
    name: member.name,
    destination: memberDestination(member.role),
  };
}

export async function activateLocalStaff(activationToken: string, previousToken?: string) {
  return completeGeneratedStaffAccess(activationToken, "activation", previousToken);
}

export async function changeLocalAccountPassword(
  token: string | undefined,
  currentPassword: string,
  password: string,
) {
  if (
    !currentPassword ||
    currentPassword.length > 128 ||
    Object.keys(
      validateLiveCredentials({ email: "", password, confirmation: password }, "password"),
    ).length
  )
    return;
  const initial = readDemo();
  const access = sessionAccess(initial, token);
  if (!access || !attemptAllowed(initial, "change-password", access.account.id)) return;
  const [salt, savedKey] = access.account.passwordHash.split(":");
  const candidate = (await derivePassword(currentPassword, salt!, 64)) as Buffer;
  if (!timingSafeEqual(candidate, Buffer.from(savedKey!, "hex"))) return;
  const hash = await hashPassword(password);
  const data = readDemo();
  const latest = sessionAccess(data, token);
  if (!latest || latest.account.passwordHash !== access.account.passwordHash) return;
  latest.account.passwordHash = hash;
  if (latest.member.role !== "owner") {
    latest.account.ownerCredential = encryptStaffPassword(dataPath(), latest.account, password);
    latest.member.passwordRevision = (latest.member.passwordRevision ?? 0) + 1;
    latest.workspace.revision++;
  }
  revokeStaffSessions(data, latest.account.workspaceId, latest.member.id);
  clearAttempts(data, "change-password", latest.account.id);
  const session = issueSession(data, latest.account);
  saveDemo(data);
  return session;
}

export async function redeemLocalStaffCode(
  username: string,
  code: string,
  password: string,
  previousToken?: string,
) {
  username = username.trim().toLowerCase();
  const normalizedCode = code.trim().toUpperCase().replace(/[-\s]/g, "");
  if (
    !validStaffUsername(username) ||
    !/^[A-F0-9]{20}$/.test(normalizedCode) ||
    Object.keys(
      validateLiveCredentials({ email: "", password, confirmation: password }, "password"),
    ).length
  )
    return;
  const initial = readDemo();
  if (!attemptAllowed(initial, "setup", username)) return;
  const match = Object.entries(initial.staffCodes ?? {}).find(([, grant]) =>
    initial.workspaces[grant.workspaceId]?.state.staff.some(
      (member) => member.id === grant.staffId && member.username === username,
    ),
  );
  if (!match || match[1].mode) return;
  const [key, initialGrant] = match;
  if (
    initialGrant.expiresAt <= Date.now() ||
    !timingSafeEqual(
      Buffer.from(initialGrant.hash, "hex"),
      Buffer.from(tokenKey(normalizedCode), "hex"),
    )
  )
    return;
  const passwordHash = await hashPassword(password);
  // Recheck after hashing so a concurrent reset, revocation or redemption wins.
  const data = readDemo();
  const grant = data.staffCodes?.[key];
  if (!grant || grant.hash !== initialGrant.hash || grant.expiresAt <= Date.now()) return;
  const workspace = data.workspaces[grant.workspaceId];
  const member = workspace?.state.staff.find((entry) => entry.id === grant.staffId);
  if (
    !workspace ||
    !member?.active ||
    member.role === "owner" ||
    member.username !== username ||
    member.revision !== grant.revision
  )
    return;
  let account = data.accounts.find(
    (entry) => entry.workspaceId === grant.workspaceId && entry.staffId === member.id,
  );
  revokeStaffSessions(data, grant.workspaceId, member.id);
  if (account) {
    account.passwordHash = passwordHash;
    account.email = "";
    account.username = username;
  } else {
    account = {
      id: randomUUID(),
      email: "",
      username,
      passwordHash,
      workspaceId: grant.workspaceId,
      staffId: member.id,
    };
    data.accounts.push(account);
  }
  account.ownerCredential = encryptStaffPassword(dataPath(), account, password);
  member.passwordRevision = (member.passwordRevision ?? 0) + 1;
  member.accessReady = true;
  member.revision++;
  workspace.revision++;
  delete data.staffCodes![key];
  clearAttempts(data, "setup", username);
  clearAttempts(data, "sign-in", username);
  const session = issueSession(data, account, previousToken);
  saveDemo(data);
  return { token: session, destination: memberDestination(member.role) };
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

function accountDestination({
  account,
  workspace,
  member,
}: NonNullable<ReturnType<typeof sessionAccess>>) {
  const { details, setup } = workspace.state.localOnboarding ?? {};
  return member.role === "owner" && (setup || details) && !setup?.onboardingCompleted
    ? manualOnboardingDestination(
        setup ?? freshManualSetup(),
        details ?? emptyOnboardingBusinessDetails,
      )
    : memberDestination(
        account.lastPanel && effectiveStaffPanels(member).includes(account.lastPanel)
          ? account.lastPanel
          : member.role,
      );
}

export function localDemoDestination(token?: string) {
  if (!token) return;
  const access = sessionAccess(readDemo(), token);
  return access ? accountDestination(access) : undefined;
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

/** Credential reads are separate from workspace snapshots and restricted to the owner. */
export function localStaffCredentials(token: string | undefined, staffId: string) {
  const data = readDemo();
  const access = sessionAccess(data, token);
  if (!access || access.member.role !== "owner")
    throw new Error("Only the restaurant owner can view staff passwords.");
  const member = access.workspace.state.staff.find((candidate) => candidate.id === staffId);
  if (!member?.active || member.role === "owner" || member.accessReady === false) return;
  const account = data.accounts.find(
    (candidate) =>
      candidate.workspaceId === access.account.workspaceId && candidate.staffId === member.id,
  );
  if (!account) return;
  return {
    username: account.username ?? account.email,
    password: decryptStaffPassword(dataPath(), account, account.ownerCredential) ?? null,
    passwordRevision: member.passwordRevision ?? 0,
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
  email = email.trim().toLowerCase();
  if (!email || email.length > 120 || !password || password.length > 128) return;
  const initial = readDemo();
  if (!attemptAllowed(initial, "sign-in", email)) return;
  const match = initial.accounts.find(
    (entry) => entry.username === email || (!!entry.email && entry.email === email),
  );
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
  const destination = accountDestination({ account, workspace, member });
  clearAttempts(data, "sign-in", email);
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
  if (member.role !== "owner") {
    account.ownerCredential = encryptStaffPassword(dataPath(), account, password);
    const savedMember = workspace.state.staff.find((candidate) => candidate.id === member.id)!;
    savedMember.passwordRevision = (savedMember.passwordRevision ?? 0) + 1;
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

export function rememberLocalStaffPanel(token: string | undefined, panel: StaffPanel) {
  const data = readDemo();
  const access = sessionAccess(data, token);
  if (!access || !effectiveStaffPanels(access.member).includes(panel)) return;
  if (access.account.lastPanel === panel) return;
  access.account.lastPanel = panel;
  saveDemo(data);
}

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
  if (command.type === "adminStaffSave") {
    const draft = command.draft;
    const target = workspace.state.staff.find((entry) => entry.id === draft.id);
    if (command.draft.username !== target?.username)
      throw new Error("Generate staff usernames through Staff access.");
  }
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
    if (target?.username) throw new Error("Use a setup code for this staff username.");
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
      const existing = next.staff.find((entry) => entry.id === person.id);
      if (
        existing?.name === person.name.trim() &&
        JSON.stringify(effectiveStaffPanels(existing)) === JSON.stringify(person.panels)
      )
        continue;
      const draft = {
        ...existing,
        id: person.id,
        name: person.name,
        contact: existing?.contact ?? "",
        accessEmail: person.email.trim().toLowerCase(),
        username: existing?.username ?? newStaffUsername(data, person.name),
        role: person.panels[0]!,
        panels: person.panels,
        outlet: adminStaffOutlet,
        active: existing?.active ?? true,
        responsibilities: undefined,
      };
      next = {
        ...next,
        staff: saveStaffMember(
          next.staff,
          draft,
          existing?.revision ?? 0,
          next.localOnboarding?.details?.country || "IN",
        ),
      };
    }
  }
  // Removing an onboarding person also closes any access already created for them.
  if (command.type === "localOnboardingSetup") {
    const removed = (previous.localOnboarding.setup?.team ?? []).filter(
      (person) => !command.setup.team.some((entry) => entry.id === person.id),
    );
    for (const person of removed) {
      const target = next.staff.find((entry) => entry.id === person.id);
      if (target?.role !== "owner" && target?.active) {
        next = {
          ...next,
          staff: next.staff.map((entry) =>
            entry.id === person.id
              ? { ...entry, active: false, revision: entry.revision + 1 }
              : entry,
          ),
        };
      }
    }
  }
  for (const target of next.staff) {
    const before = previous.staff.find((entry) => entry.id === target.id);
    if (
      !before ||
      (before.active === target.active &&
        before.role === target.role &&
        JSON.stringify(effectiveStaffPanels(before)) ===
          JSON.stringify(effectiveStaffPanels(target)))
    )
      continue;
    revokeStaffSessions(data, access.account.workspaceId, target.id);
    delete data.staffCodes?.[staffCodeKey(access.account.workspaceId, target.id)];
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
