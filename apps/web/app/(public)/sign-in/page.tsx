import { authConfigurationStatus } from "@/lib/auth/config";
import { safeAuthDestination } from "@/lib/auth/redirects";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";
import { localDemoAllowed } from "@/lib/local-demo-session";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthLoading } from "@/components/auth/auth-loading";
import { AuthRouteError } from "@/components/auth/auth-route-error";
import { AuthShell } from "@/components/auth/auth-shell";
import { LiveSignInForm } from "@/components/auth/live-auth-forms";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = publicPageMetadata("Sign in");

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    preview?: string | string[];
    error?: string | string[];
    next?: string | string[];
  }>;
}) {
  const query = await searchParams;
  if (localDemoMode || !previewMode) {
    const messages: Record<string, string> = {
      "auth-failed": "Couldn’t sign in. Try again.",
      "confirmation-failed": "Link invalid or expired. Request a new one.",
      "google-unavailable": "Google sign-in is unavailable. Sign in with email or try again.",
      "google-cancelled": "Google sign-in was cancelled.",
      "sign-out-incomplete": "Signed out here. The account service couldn’t confirm revocation.",
      configuration: "Sign-in unavailable. Try again later.",
    };
    return (
      <AuthShell>
        <LiveSignInForm
          next={safeAuthDestination(query.next)}
          configured={
            localDemoMode ? await localDemoAllowed() : authConfigurationStatus().configured
          }
          local={localDemoMode}
          api={nestAuthMode}
          message={typeof query.error === "string" ? messages[query.error] : undefined}
        />
      </AuthShell>
    );
  }
  if (query.preview === "loading") return <AuthLoading />;
  if (query.preview === "error") return <AuthRouteError />;
  return (
    <AuthShell>
      <SignInForm />
    </AuthShell>
  );
}
