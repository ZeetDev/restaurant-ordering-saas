"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { setupStaffPasswordAction } from "@/lib/auth/actions";
import type { AuthActionState } from "@/lib/auth/types";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthBackLink, AuthHeading } from "./auth-shell";
import { AuthValidationSummary } from "./auth-snackbar";

const initialState: AuthActionState = { submission: 0 };

export function StaffSetupForm() {
  const [state, action, pending] = useActionState(setupStaffPasswordAction, initialState);
  const [values, setValues] = useState({ username: "", code: "", password: "", confirmation: "" });
  const change = (key: keyof typeof values, value: string) =>
    setValues((previous) => ({ ...previous, [key]: value }));
  const { feedback } = useHaptics();
  const errors = state.errors ?? {};
  return (
    <>
      <AuthBackLink />
      <AuthHeading
        title="Set up staff access"
        description="Use the details shared by your restaurant owner, then choose a password."
      />
      <AuthActionError message={state.message ?? ""} revision={state.submission} />
      <form action={action} noValidate className="grid gap-5" onSubmit={() => feedback("tap")}>
        <AuthValidationSummary
          errors={errors}
          prefix="staff-setup"
          submission={state.submission ?? 0}
        />
        <AuthField id="staff-setup-username" label="Staff username" error={errors.username}>
          <Input
            id="staff-setup-username"
            name="username"
            placeholder="alex.84b1c903"
            value={values.username}
            onChange={(event) => change("username", event.target.value)}
            leftIcon={<Icon name="person" />}
            required
            maxLength={80}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            disabled={pending}
            aria-invalid={!!errors.username}
            aria-describedby={fieldDescription("staff-setup-username", errors.username)}
          />
        </AuthField>
        <AuthField id="staff-setup-code" label="Setup code" error={errors.code}>
          <Input
            id="staff-setup-code"
            name="code"
            placeholder="A1B2C-D3E4F-5A6B7-C8D9E"
            value={values.code}
            onChange={(event) => change("code", event.target.value)}
            leftIcon={<Icon name="key" />}
            required
            maxLength={40}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={pending}
            aria-invalid={!!errors.code}
            aria-describedby={fieldDescription("staff-setup-code", errors.code)}
          />
        </AuthField>
        <AuthField
          id="staff-setup-password"
          label="New password"
          error={errors.password}
          hint="Use 12–128 characters with a letter and number."
        >
          <PasswordInput
            id="staff-setup-password"
            name="password"
            placeholder="RiverTable2026!"
            value={values.password}
            onChange={(event) => change("password", event.target.value)}
            leftIcon={<Icon name="lock" />}
            required
            maxLength={128}
            autoComplete="new-password"
            disabled={pending}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("staff-setup-password", errors.password, true)}
          />
        </AuthField>
        <AuthField
          id="staff-setup-confirmation"
          label="Confirm password"
          error={errors.confirmation}
        >
          <PasswordInput
            id="staff-setup-confirmation"
            name="confirmation"
            placeholder="RiverTable2026!"
            value={values.confirmation}
            onChange={(event) => change("confirmation", event.target.value)}
            leftIcon={<Icon name="lock" />}
            required
            maxLength={128}
            autoComplete="new-password"
            disabled={pending}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("staff-setup-confirmation", errors.confirmation)}
          />
        </AuthField>
        <Button size="md" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Saving password…" : "Save password and continue"}
        </Button>
      </form>
      <Typography variant="B2" tone="muted" className="mt-6">
        Need a new code? Ask your restaurant owner. Already set up?{" "}
        <Typography as={Link} href="/sign-in" variant="S3" tone="link">
          Sign in
        </Typography>
      </Typography>
    </>
  );
}
