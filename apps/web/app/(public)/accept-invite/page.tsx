import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Set up your account");

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    preview?: string | string[];
    workspace?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : "";
  const scenario = typeof query.preview === "string" ? query.preview : "";
  return (
    <AuthShell>
      <PasswordSetup
        key={`${token}:${scenario}:${query.workspace}`}
        kind="invite"
        token={token}
        scenario={scenario}
        workspace={typeof query.workspace === "string" ? query.workspace : ""}
      />
    </AuthShell>
  );
}
