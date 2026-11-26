import { previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveResetPasswordForm } from "@/components/auth/live-auth-forms";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Reset password");

export default async function ResetPasswordPage() {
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
