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

import { AuthActionError, AuthField, fieldDescription } from "@/components/auth/auth-field";
import { AuthValidationSummary as FormValidationSummary } from "@/components/auth/auth-snackbar";
import { GooglePreviewButton } from "@/components/auth/google-preview-button";

export function OwnerSignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  function clear(field: string) {
    setErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setError("");
  }
  return (
    <>
      <div className="mb-8">
        <Typography as="h1" variant="H1" className="text-balance wrap-anywhere">
          Create your account
        </Typography>
      </div>
      <GooglePreviewButton />
      <AuthActionError message={error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const next = validateLiveCredentials({ name, email, password, confirmation }, "sign-up");
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            setSubmission((previous) => previous + 1);
            return;
          }
          setPassword("");
          setConfirmation("");
          hapticFeedback("tap");
          // This is a design transition, not proof of account creation or email verification.
          router.push("/onboarding?step=restaurant");
        }}
      >
        <FormValidationSummary errors={errors} prefix="signup" submission={submission} />
        <AuthField id="signup-name" label="Your name" error={errors.name}>
          <Input
            leftIcon={<Icon name="person" />}
            id="signup-name"
            placeholder="Alex Morgan"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            aria-invalid={!!errors.name}
            aria-describedby={fieldDescription("signup-name", errors.name)}
            onChange={(event) => {
              setName(event.target.value);
              clear("name");
            }}
          ></Input>
        </AuthField>
        <AuthField id="signup-email" label="Email address" error={errors.email}>
          <Input
            leftIcon={<Icon name="mail" />}
            id="signup-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            value={email}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("signup-email", errors.email)}
            onChange={(event) => {
              setEmail(event.target.value);
              clear("email");
            }}
          ></Input>
        </AuthField>
        <AuthField
          id="signup-password"
          label="Password"
          error={errors.password}
          hint="12–128 characters with a letter and number."
        >
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="signup-password"
            placeholder="RiverTable2026!"
            name="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("signup-password", errors.password, true)}
            onChange={(event) => {
              setPassword(event.target.value);
              clear("password");
            }}
          ></PasswordInput>
        </AuthField>
        <AuthField id="signup-confirmation" label="Confirm password" error={errors.confirmation}>
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="signup-confirmation"
            placeholder="RiverTable2026!"
            name="confirmation"
            visibilityLabel="password confirmation"
            autoComplete="new-password"
            maxLength={128}
            required
            value={confirmation}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("signup-confirmation", errors.confirmation)}
            onChange={(event) => {
              setConfirmation(event.target.value);
              clear("confirmation");
            }}
          ></PasswordInput>
        </AuthField>
        <Button size="md" type="submit">
          Create account
        </Button>
      </form>
      <Typography variant="B2" tone="muted" className="mt-6">
        Already have an account?{" "}
        <Typography
          as={Link}
          variant="S3"
          tone="link"
          href="/sign-in"
          className="inline-flex min-h-11 items-center rounded-full px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Typography>
      </Typography>
    </>
  );
}
