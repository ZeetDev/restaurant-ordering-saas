import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthShell } from "@/components/auth/auth-shell";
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
      <PasswordRecoveryForm demoMode={query.preview === "demo"} />
    </AuthShell>
  );
}
