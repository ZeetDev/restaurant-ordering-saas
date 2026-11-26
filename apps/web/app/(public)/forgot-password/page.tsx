import { authConfigurationStatus } from "@/lib/auth/config";
import { previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveForgotPasswordForm } from "@/components/auth/live-auth-forms";
import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";

export const metadata = publicPageMetadata("Forgot password");

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[]; error?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <AuthShell>
      {previewMode ? (
        <PasswordRecoveryForm />
      ) : (
        <LiveForgotPasswordForm
          configured={authConfigurationStatus().configured}
          message={
            query.error === "link-unavailable"
              ? "This reset link is no longer available. Request a new one."
              : undefined
          }
        />
      )}
    </AuthShell>
  );
}
