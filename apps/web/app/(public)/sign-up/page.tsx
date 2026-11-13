import type { Metadata } from "next";

import { authConfigurationStatus } from "@/lib/auth/config";
import { previewMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveSignUpForm } from "@/components/auth/live-auth-forms";
import { OwnerSignupForm } from "@/components/owner/owner-signup-form";

export const metadata: Metadata = {
  title: { absolute: "Create your owner account · Table Service" },
};
export default function SignUpPage() {
  return (
    <AuthShell>
      {previewMode ? (
        <OwnerSignupForm />
      ) : (
        <LiveSignUpForm configured={authConfigurationStatus().configured} />
      )}
    </AuthShell>
  );
}
