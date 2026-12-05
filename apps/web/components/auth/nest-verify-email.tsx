"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { verifyNestEmailAction } from "@/lib/auth/actions";

import { AuthResult } from "./auth-interactions";
import { AuthBackLink, AuthHeading } from "./auth-shell";
import { LiveVerifyEmailForm } from "./live-auth-forms";

export function NestVerifyEmail({ hasLink, message }: { hasLink: boolean; message?: string }) {
  const [state, submit, pending] = useActionState(verifyNestEmailAction, {});
  useEffect(() => {
    if (state.success) hapticFeedback("success");
  }, [state.success]);

  if (state.success)
    return (
      <AuthResult>
        <AuthHeading icon="check" title="Email verified" description="You can now sign in." />
        <Button size="md" className="w-full" nativeButton={false} render={<Link href="/sign-in" />}>
          Sign in
        </Button>
      </AuthResult>
    );
  if (!hasLink) return <LiveVerifyEmailForm api message={message} />;
  return (
    <>
      <AuthBackLink />
      <AuthHeading icon="mail" title="Verify your email" />
      {state.message && (
        <Typography tone="error" role="alert" className="mb-4">
          {state.message}
        </Typography>
      )}
      <form action={submit} onSubmit={() => hapticFeedback("tap")} className="grid gap-4">
        <Button size="md" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Verifying email…" : "Verify email"}
        </Button>
        <Typography as={Link} href="/verify-email/resend" tone="link" variant="B2">
          Request a new link
        </Typography>
      </form>
    </>
  );
}
