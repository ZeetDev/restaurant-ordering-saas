"use client";

import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";

import { useRestaurantPreviewReady, useRestaurantPreviewScope } from "@/lib/use-restaurant-preview";

import { AuthLoading } from "@/components/auth/auth-loading";
import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";

export function LocalOnboardingBoundary({ children }: { children: React.ReactNode }) {
  const ready = useRestaurantPreviewReady();
  const scope = useRestaurantPreviewScope();
  if (!ready) return <AuthLoading />;
  if (scope) return children;
  return (
    <AuthShell>
      <AuthHeading title="Sign in to continue" />
      <Button nativeButton={false} render={<Link href="/sign-in?next=/onboarding" />}>
        Sign in
      </Button>
    </AuthShell>
  );
}
