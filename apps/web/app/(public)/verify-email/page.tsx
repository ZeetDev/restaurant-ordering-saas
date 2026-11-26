import type { Metadata } from "next";

import { authConfigurationStatus } from "@/lib/auth/config";
import { previewMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveVerifyEmailForm } from "@/components/auth/live-auth-forms";
import { OwnerVerification } from "@/components/owner/owner-verification";

export const metadata: Metadata = { title: { absolute: "Verify email · Table Service" } };
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const query = await searchParams;
  if (!previewMode)
    return (
      <AuthShell>
        <LiveVerifyEmailForm
          configured={authConfigurationStatus().configured}
          message={
            query.error === "link-unavailable"
              ? "This link is no longer available. Request a new verification link."
              : undefined
          }
        />
      </AuthShell>
    );
  return (
    <AuthShell>
      <OwnerVerification />
    </AuthShell>
  );
}
