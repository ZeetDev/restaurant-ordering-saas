import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthLoading } from "@/components/auth/auth-loading";
import { AuthRouteError } from "@/components/auth/auth-route-error";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = publicPageMetadata("Sign in");

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const query = await searchParams;
  if (query.preview === "loading") return <AuthLoading />;
  if (query.preview === "error") return <AuthRouteError />;
  const scenario = typeof query.preview === "string" ? query.preview : "";
  return (
    <AuthShell>
      <SignInForm key={scenario} scenario={scenario} />
    </AuthShell>
  );
}
