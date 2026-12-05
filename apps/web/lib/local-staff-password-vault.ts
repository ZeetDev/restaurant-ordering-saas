import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type StaffPasswordRecord = {
  version: 1;
  iv: string;
  tag: string;
  ciphertext: string;
};

type CredentialIdentity = {
  id: string;
  workspaceId: string;
  staffId: string;
  passwordHash: string;
};

function readKey(directory: string) {
  try {
    const key = readFileSync(join(directory, "staff-credentials.key"));
    if (key.length !== 32) throw new Error("The local staff credential key is invalid.");
    return key;
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === "ENOENT") return;
    throw cause;
  }
}

function credentialKey(directory: string) {
  const existing = readKey(directory);
  if (existing) return existing;
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const key = randomBytes(32);
  try {
    writeFileSync(join(directory, "staff-credentials.key"), key, { mode: 0o600, flag: "wx" });
    return key;
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== "EEXIST") throw cause;
    const created = readKey(directory);
    if (!created) throw new Error("The local staff credential key is unavailable.", { cause });
    return created;
  }
}

function associatedData(identity: CredentialIdentity) {
  // Bind the encrypted value to this account and its current sign-in hash.
  return Buffer.from(
    JSON.stringify([
      "staff-password-v1",
      identity.workspaceId,
      identity.staffId,
      identity.id,
      identity.passwordHash,
    ]),
  );
}

export function encryptStaffPassword(
  directory: string,
  identity: CredentialIdentity,
  password: string,
): StaffPasswordRecord {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", credentialKey(directory), iv);
  cipher.setAAD(associatedData(identity));
  const ciphertext = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  return {
    version: 1,
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
  };
}

export function decryptStaffPassword(
  directory: string,
  identity: CredentialIdentity,
  record?: StaffPasswordRecord,
) {
  if (!record || record.version !== 1) return;
  try {
    const key = readKey(directory);
    if (!key) return;
    const iv = Buffer.from(record.iv, "base64url");
    const tag = Buffer.from(record.tag, "base64url");
    if (iv.length !== 12 || tag.length !== 16) return;
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(associatedData(identity));
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(Buffer.from(record.ciphertext, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    // A lost key or modified record cannot yield a trustworthy current password.
    return;
  }
}
