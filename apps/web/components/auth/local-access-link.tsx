import { localDemoAllowed } from "@/lib/local-demo-session";
import { localLinkAvailable } from "@/lib/local-demo-store";

import { AuthBackLink, AuthHeading, AuthShell } from "./auth-shell";
import { LiveResetPasswordForm } from "./live-auth-forms";

export async function LocalAccessLink({
  kind,
  token,
}: {
  kind: "invite" | "reset";
  token?: string | string[];
}) {
  const link =
    typeof token === "string" && (await localDemoAllowed()) && localLinkAvailable(token, kind)
      ? { kind, token }
      : null;
  return (
    <AuthShell>
      {link ? (
        <LiveResetPasswordForm localLink={link} />
      ) : (
        <>
          <AuthBackLink />
          <AuthHeading
            icon="key"
            title="Link unavailable"
            description="Ask the restaurant owner for a fresh link."
          />
        </>
      )}
    </AuthShell>
  );
}
