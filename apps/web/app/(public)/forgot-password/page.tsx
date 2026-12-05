import { authConfigurationStatus } from "@/lib/auth/config";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthBackLink, AuthHeading, AuthShell } from "@/components/auth/auth-shell";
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
      {localDemoMode ? (
        <>
          <AuthBackLink />
          <AuthHeading
            icon="key"
            title="Password recovery unavailable"
            description="For a staff account, ask the restaurant owner for a reset link."
          />
        </>
      ) : previewMode ? (
        <PasswordRecoveryForm />
      ) : (
        <LiveForgotPasswordForm
          api={nestAuthMode}
          configured={authConfigurationStatus().configured}
          message={
            query.error === "link-unavailable"
              ? "Reset link unavailable. Request a new one."
              : undefined
          }
        />
      )}
    </AuthShell>
  );
}
