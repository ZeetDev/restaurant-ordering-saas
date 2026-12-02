"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { validateLiveCredentials } from "@/lib/auth/validation";
import { previewMode } from "@/lib/deployment-mode";

import { AuthValidationSummary as FormValidationSummary } from "@/components/auth/auth-snackbar";

import { authDemoContact, authDemoDestination, authDemoPassword } from "@/data/static/auth";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthHeading } from "./auth-shell";
import { AuthNotice } from "./auth-snackbar";
import { GooglePreviewButton } from "./google-preview-button";

/** Demo entry selects an isolated preview actor; it never establishes a live session. */
export function SignInForm() {
  const router = useRouter();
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
      <AuthActionError message={error} revision={submission} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmission((previous) => previous + 1);
          const next = validateLiveCredentials({ email: contact, password }, "sign-in");
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            return;
          }
          if (
            previewMode &&
            contact.trim().toLowerCase() === authDemoContact &&
            password === authDemoPassword
          ) {
            hapticFeedback("tap");
            setPassword("");
            router.push(authDemoDestination);
            return;
          }
          hapticFeedback("error");
          setError(
            previewMode
              ? "Email or password is incorrect."
              : "Sign-in unavailable. Try again later.",
          );
        }}
      >
        <FormValidationSummary errors={errors} prefix="sign-in" submission={submission} />
        <AuthField id="sign-in-email" label="Email address" error={errors.email}>
          <Input
            leftIcon={<Icon name="mail" />}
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
            leftIcon={<Icon name="lock" />}
            id="sign-in-password"
            placeholder="RiverTable2026!"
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
        {caps && <AuthNotice type="warning" message="Caps Lock is on." />}
        <div className="-mt-2 flex justify-end">
          <Typography
            as={Link}
            variant="S3"
            tone="link"
            href="/forgot-password"
            className="inline-flex min-h-11 items-center rounded-full px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Forgot password?
          </Typography>
        </div>
        <Button size="md" type="submit">
          Sign in
        </Button>
      </form>
      <Typography variant="B2" tone="muted" className="mt-6">
        New here?{" "}
        <Typography
          as={Link}
          variant="S3"
          tone="link"
          href="/sign-up"
          className="inline-flex min-h-11 items-center rounded-full px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create account
        </Typography>
      </Typography>
    </>
  );
}
