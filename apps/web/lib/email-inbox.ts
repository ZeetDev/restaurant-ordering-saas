// @ts-expect-error Native Node tests load TypeScript source directly.
import { emailInboxes } from "../data/static/email-inboxes.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateLiveCredentials } from "./auth/validation.ts";

export function emailInbox(email: string) {
  const normalized = email.trim().toLowerCase();
  if (Object.keys(validateLiveCredentials({ email: normalized }, "recovery")).length) return null;
  const domain = normalized.split("@")[1];
  return {
    email: normalized,
    href: emailInboxes.find((provider) => provider.domains.includes(domain ?? ""))?.href,
  };
}
