import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { authConfigurationStatus } from "@/lib/auth/config";
import { readNestLink } from "@/lib/auth/nest-session";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveVerifyEmailForm } from "@/components/auth/live-auth-forms";
import { NestVerifyEmail } from "@/components/auth/nest-verify-email";
import { OwnerVerification } from "@/components/owner/owner-verification";

export const metadata: Metadata = { title: { absolute: "Verify email · Table Service" } };
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const query = await searchParams;
  if (localDemoMode) redirect("/sign-in");
  if (nestAuthMode) {
    const configured = authConfigurationStatus().configured;
    return (
      <AuthShell>
        {configured ? (
          <NestVerifyEmail
            hasLink={!!(await readNestLink("verify"))}
            message={
              query.error === "link-unavailable"
                ? "Link unavailable. Request a new one."
                : undefined
            }
          />
        ) : (
          <LiveVerifyEmailForm api configured={false} />
        )}
      </AuthShell>
    );
  }
  if (!previewMode)
    return (
      <AuthShell>
        <LiveVerifyEmailForm
          configured={authConfigurationStatus().configured}
          message={
            query.error === "link-unavailable" ? "Link unavailable. Request a new one." : undefined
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
