import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { OwnerVerification } from "@/components/owner/owner-verification";

export const metadata: Metadata = { title: { absolute: "Verify email · Table Service" } };
export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <OwnerVerification />
    </AuthShell>
  );
}
