import { authConfigurationStatus } from "@/lib/auth/config";
import { previewMode } from "@/lib/deployment-mode";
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
  searchParams: Promise<{ preview?: string | string[]; error?: string | string[] }>;
}) {
  const query = await searchParams;
  if (!previewMode) {
    const messages: Record<string, string> = {
      "auth-failed": "Sign-in could not be completed. Please try again.",
      "confirmation-failed":
        "This confirmation link is invalid or expired. Request a fresh link and try again.",
      configuration: "Account services are not configured yet. Please try again later.",
    };
    return (
      <AuthShell>
        <LiveSignInForm
          configured={authConfigurationStatus().configured}
          message={typeof query.error === "string" ? messages[query.error] : undefined}
        />
      </AuthShell>
    );
  }
  if (query.preview === "loading") return <AuthLoading />;
  if (query.preview === "error") return <AuthRouteError />;
  const scenario = typeof query.preview === "string" ? query.preview : "";
  return (
    <AuthShell>
      <SignInForm key={scenario} scenario={scenario} />
    </AuthShell>
  );
}
