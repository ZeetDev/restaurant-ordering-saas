import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Reset password");

export default async function ResetPasswordPage({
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
        kind="reset"
        token={token}
        scenario={scenario}
        workspace={typeof query.workspace === "string" ? query.workspace : ""}
      />
    </AuthShell>
  );
}
