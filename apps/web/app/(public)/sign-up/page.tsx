import type { Metadata } from "next";

import { authConfigurationStatus } from "@/lib/auth/config";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";
import { localDemoAllowed } from "@/lib/local-demo-session";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveSignUpForm } from "@/components/auth/live-auth-forms";
import { OwnerSignupForm } from "@/components/owner/owner-signup-form";

export const metadata: Metadata = {
  title: { absolute: "Create your owner account · Table Service" },
};
export default async function SignUpPage() {
  return (
    <AuthShell>
      {localDemoMode ? (
        <LiveSignUpForm configured={await localDemoAllowed()} local />
      ) : previewMode ? (
        <OwnerSignupForm />
      ) : (
        <LiveSignUpForm api={nestAuthMode} configured={authConfigurationStatus().configured} />
      )}
    </AuthShell>
  );
}
