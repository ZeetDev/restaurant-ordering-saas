import { notFound } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { nestAuthMode } from "@/lib/deployment-mode";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveAuthUnavailable } from "@/components/auth/live-auth-forms";
import { NestAccount } from "@/components/auth/nest-account";

export const metadata = { title: "Your account · Table Service", robots: { index: false } };

export default function AuthAccountPage() {
  if (!nestAuthMode) notFound();
  return (
    <AuthShell>
      {authConfigurationStatus().configured ? <NestAccount /> : <LiveAuthUnavailable />}
    </AuthShell>
  );
}
