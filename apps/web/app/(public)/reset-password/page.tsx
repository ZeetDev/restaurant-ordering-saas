import { previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveResetPasswordForm } from "@/components/auth/live-auth-forms";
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
  if (!previewMode) {
    await requireVerifiedUser();
    return (
      <AuthShell>
        <LiveResetPasswordForm />
      </AuthShell>
    );
  }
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
