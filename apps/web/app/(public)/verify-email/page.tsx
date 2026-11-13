import type { Metadata } from "next";

import { authConfigurationStatus } from "@/lib/auth/config";
import { previewMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveVerifyEmailForm } from "@/components/auth/live-auth-forms";
import { OwnerVerification } from "@/components/owner/owner-verification";

export const metadata: Metadata = { title: { absolute: "Verify email · Table Service" } };
export default function VerifyEmailPage() {
  if (!previewMode)
    return (
      <AuthShell>
        <LiveVerifyEmailForm configured={authConfigurationStatus().configured} />
      </AuthShell>
    );
  return (
    <AuthShell>
      <OwnerVerification />
    </AuthShell>
  );
}
