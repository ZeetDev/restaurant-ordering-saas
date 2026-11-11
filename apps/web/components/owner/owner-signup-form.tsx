"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { IconArrowRight } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { PasswordInput } from "@workspace/ui/components/password-input";

import { ownerDestination, validateOwnerSignup } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AuthActionError, AuthField, fieldDescription } from "@/components/auth/auth-field";
import { AuthHeading } from "@/components/auth/auth-shell";

export function OwnerSignupForm() {
  const { state, ready, storageIssue } = useOwnerSetup();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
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
      <AuthHeading
        title="Your restaurant starts here"
        description="Create your owner account. Next, we’ll help you add your restaurant, menu and tables."
      />
      {storageIssue && (
        <Notice tone="warning" className="mb-5">
          {storageIssue}
        </Notice>
      )}
      {state ? (
        <>
          <Notice title="Your setup is already saved" className="mb-5">
            A setup for {state.owner.email} is saved in this browser. Continue where you left off.
          </Notice>
          <Button
            size="xl"
            className="w-full"
            nativeButton={false}
            render={<Link href={ownerDestination(state)} />}
          >
            Continue your setup
            <IconArrowRight aria-hidden="true" />
          </Button>
        </>
      ) : (
        <>
          <AuthActionError message={error} />
          <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready || pending) return;
              const next = validateOwnerSignup(name, email, password, confirmation);
              setErrors(next);
              setError("");
              if (Object.keys(next).length) {
                setSubmission((previous) => previous + 1);
                return;
              }
              try {
                ownerSetup.start(crypto.randomUUID(), name, email);
                setPassword("");
                setConfirmation("");
                startTransition(() => router.push("/verify-email"));
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "We couldn’t save your setup. Your details are still here; try again.",
                );
              }
            }}
          >
            <FormValidationSummary errors={errors} prefix="signup" submission={submission} />
            <AuthField id="signup-name" label="Your full name" error={errors.name}>
              <Input
                id="signup-name"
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
              />
            </AuthField>
            <AuthField id="signup-email" label="Work email" error={errors.email}>
              <Input
                id="signup-email"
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
              />
            </AuthField>
            <AuthField
              id="signup-password"
              label="Password"
              error={errors.password}
              hint="Use 12–128 characters, including a letter and a number."
            >
              <PasswordInput
                id="signup-password"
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
              />
            </AuthField>
            <AuthField
              id="signup-confirmation"
              label="Confirm password"
              error={errors.confirmation}
            >
              <PasswordInput
                id="signup-confirmation"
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
              />
            </AuthField>
            <Button
              type="submit"
              size="xl"
              className="w-full"
              disabled={!ready}
              isLoading={pending}
              loadingText="Continuing"
            >
              Create owner account
              <IconArrowRight aria-hidden="true" />
            </Button>
          </form>
          <p className="mt-5 text-xs/5 text-muted-foreground">
            UI preview · Use a sample password. Passwords are validated and discarded; no real
            account or email is created.
          </p>
        </>
      )}
      <p className="mt-6 text-body text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="inline-flex min-h-11 items-center rounded-control px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-xs/5 text-muted-foreground">
        Joining an existing team? Ask your restaurant admin for your personal invitation link.
      </p>
    </>
  );
}
