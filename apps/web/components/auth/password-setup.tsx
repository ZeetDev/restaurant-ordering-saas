"use client";

import { useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { validateLiveCredentials } from "@/lib/auth/validation";

import { AuthValidationSummary as FormValidationSummary } from "@/components/auth/auth-snackbar";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthBackLink, AuthHeading } from "./auth-shell";

/** UI-only password form. Real link verification and account updates belong on the server. */
export function PasswordSetup({ kind }: { kind: "reset" | "invite" }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  return (
    <>
      <AuthBackLink />
      <AuthHeading title={kind === "invite" ? "Create your password" : "Choose a new password"} />
      <AuthActionError message={error} revision={submission} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmission((previous) => previous + 1);
          const next = validateLiveCredentials({ email: "", password, confirmation }, "password");
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            return;
          }
          hapticFeedback("error");
          setError("Password updates unavailable. Try again later.");
        }}
      >
        <FormValidationSummary errors={errors} prefix="setup" submission={submission} />
        <AuthField
          id="setup-password"
          label="New password"
          error={errors.password}
          hint="12–128 characters with a letter and number."
        >
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="setup-password"
            placeholder="RiverTable2026!"
            name="new-password"
            visibilityLabel="new password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("setup-password", errors.password, true)}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        <AuthField id="setup-confirmation" label="Confirm new password" error={errors.confirmation}>
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="setup-confirmation"
            placeholder="RiverTable2026!"
            name="password-confirmation"
            visibilityLabel="password confirmation"
            autoComplete="new-password"
            required
            maxLength={128}
            value={confirmation}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("setup-confirmation", errors.confirmation)}
            onChange={(event) => {
              setConfirmation(event.target.value);
              if (errors.confirmation)
                setErrors((previous) => ({ ...previous, confirmation: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        <Button size="md" type="submit">
          {kind === "invite" ? "Finish account setup" : "Reset password"}
        </Button>
      </form>
    </>
  );
}
