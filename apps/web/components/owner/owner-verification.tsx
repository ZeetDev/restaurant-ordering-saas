"use client";

import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";

export function OwnerVerification({
  initialEmail = "",
  linkRequested = false,
}: {
  initialEmail?: string;
  linkRequested?: boolean;
}) {
  return (
    <PasswordRecoveryForm
      kind="verification"
      initialEmail={initialEmail}
      linkRequested={linkRequested}
    />
  );
}
