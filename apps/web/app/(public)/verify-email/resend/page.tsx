import { notFound } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { nestAuthMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveVerifyEmailForm } from "@/components/auth/live-auth-forms";

export default function ResendVerificationPage() {
  if (!nestAuthMode) notFound();
  return (
    <AuthShell>
      <LiveVerifyEmailForm api configured={authConfigurationStatus().configured} />
    </AuthShell>
  );
}
