import { authConfigurationStatus } from "@/lib/auth/config";
import { readNestLink } from "@/lib/auth/nest-session";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveResetPasswordForm } from "@/components/auth/live-auth-forms";
import { LocalAccessLink } from "@/components/auth/local-access-link";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Reset password");

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  if (localDemoMode) return <LocalAccessLink kind="reset" token={(await searchParams).token} />;
  if (nestAuthMode) {
    const configured = authConfigurationStatus().configured;
    return (
      <AuthShell>
        <LiveResetPasswordForm
          api
          configured={configured}
          sessionReady={configured && !!(await readNestLink("reset"))}
        />
      </AuthShell>
    );
  }
  if (!previewMode) {
    await requireVerifiedUser();
    return (
      <AuthShell>
        <LiveResetPasswordForm />
      </AuthShell>
    );
  }
  return (
    <AuthShell>
      <PasswordSetup kind="reset" />
    </AuthShell>
  );
}
