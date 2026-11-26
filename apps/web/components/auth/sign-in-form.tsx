"use client";

import { useState } from "react";
import Link from "next/link";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Input } from "@workspace/ui/components/m3e/input";

import { validateLiveCredentials } from "@/lib/auth/validation";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthHeading } from "./auth-shell";
import { GooglePreviewButton } from "./google-preview-button";

/** UI-only entry: never reads saved accounts or establishes a session. */
export function SignInForm() {
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [caps, setCaps] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  return (
    <>
      <AuthHeading title="Welcome back" />
      <GooglePreviewButton />
      <AuthActionError message={error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const next = validateLiveCredentials({ email: contact, password }, "sign-in");
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            setSubmission((previous) => previous + 1);
            return;
          }
          setError("Sign-in is not connected yet. Please try again later.");
        }}
      >
        <FormValidationSummary errors={errors} prefix="sign-in" submission={submission} />
        <AuthField id="sign-in-email" label="Email address" error={errors.email}>
          <Input
            id="sign-in-email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            placeholder="alex@example.com"
            value={contact}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("sign-in-email", errors.email)}
            onChange={(event) => {
              setContact(event.target.value);
              setError("");
              if (errors.email) setErrors((previous) => ({ ...previous, email: undefined }));
            }}
          ></Input>
        </AuthField>
        <AuthField id="sign-in-password" label="Password" error={errors.password}>
          <PasswordInput
            id="sign-in-password"
            placeholder="e.g. RiverTable2026!"
            name="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("sign-in-password", errors.password)}
            onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
            onBlur={() => setCaps(false)}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
              if (errors.password) setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        {caps && (
          <p role="status" className="text-body-small text-on-tertiary-container">
            Caps Lock is on.
          </p>
        )}
        <div className="-mt-2 flex justify-end">
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center rounded-full px-2 text-label-large font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Forgot password?
          </Link>
        </div>
        <Button size="md" type="submit">
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-body-medium text-muted-foreground">
        New here?{" "}
        <Link
          href="/sign-up"
          className="inline-flex min-h-11 items-center rounded-full px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create account
        </Link>
      </p>
    </>
  );
}
