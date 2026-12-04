import { type StaffInvitationEmail, staffInvitationEmail } from "./staff-invitation-email";

export function staffEmailConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.STAFF_EMAIL_FROM?.trim();
  const app = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!key || !from || !app)
    throw new Error(
      "Email delivery needs RESEND_API_KEY and STAFF_EMAIL_FROM. Add them to the server environment, or generate a password to share.",
    );
  if (
    /[\r\n]/.test(from) ||
    !/^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(from.match(/<([^>]+)>$/)?.[1] ?? from)
  )
    throw new Error("Set STAFF_EMAIL_FROM to a verified sender address.");
  const origin = new URL(app);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (
    (origin.protocol !== "https:" && !(loopback && origin.protocol === "http:")) ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== "/"
  )
    throw new Error(
      "Set NEXT_PUBLIC_APP_URL to the app’s trusted HTTPS origin, or localhost for development.",
    );
  return { key, from, origin: origin.origin };
}

export async function sendStaffInvitation(
  config: ReturnType<typeof staffEmailConfig>,
  recipient: string,
  invitation: StaffInvitationEmail,
  id: string,
) {
  const payload = { from: config.from, to: [recipient], ...staffInvitationEmail(invitation) };
  // Retry the identical payload and key. Resend deduplicates ambiguous sends for 24 hours.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": id,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if ((response.status === 429 || response.status >= 500) && attempt === 0) continue;
      if (!response.ok) throw new Error("Email provider declined the invitation.");
      const result = (await response.json()) as { id?: unknown };
      if (typeof result.id !== "string") throw new Error("Email provider response was incomplete.");
      return result.id;
    } catch {
      if (attempt === 1)
        throw new Error(
          "Email sending could not be confirmed. Generate a new invitation or a password to share.",
        );
    }
  }
  throw new Error("Email sending could not be confirmed. Try again.");
}
