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
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <AuthShell>
      {previewMode ? (
        <PasswordRecoveryForm demoMode={query.preview === "demo"} />
      ) : (
        <LiveForgotPasswordForm configured={authConfigurationStatus().configured} />
      )}
    </AuthShell>
  );
}
