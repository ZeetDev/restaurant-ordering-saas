"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";

import { validateBusinessLocale } from "@/lib/business-money";
import { ownerDestination, validateOwnerSignup } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AuthActionError, AuthField, fieldDescription } from "@/components/auth/auth-field";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";

import { SignupLocationFields } from "./signup-location-fields";

export function OwnerSignupForm() {
  const { state, ready, storageIssue } = useOwnerSetup();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stage, setStage] = useState<"location" | "account">("location");
  const [country, setCountry] = useState("");
  const [currency, setCurrency] = useState("");
  const [opening, setOpening] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (opening) heading.current?.focus();
  }, [stage, opening]);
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
  function openStage(next: "location" | "account") {
    setStage(next);
    setOpening((value) => value + 1);
    setErrors({});
    setError("");
  }
  const countryLabel = businessCountries.find((option) => option.value === country)?.label;
  const currencyLabel = businessCurrencies.find((option) => option.value === currency)?.label;
  return (
    <>
      {!state && (
        <ol
          aria-label="Create account progress"
          className="mb-6 flex flex-wrap gap-3 text-body-small"
        >
          <li
            aria-current={stage === "location" ? "step" : undefined}
            className={
              stage === "location" ? "font-semibold text-foreground" : "text-muted-foreground"
            }
          >
            Location
          </li>
          <li aria-hidden="true" className="text-muted-foreground">
            /
          </li>
          <li
            aria-current={stage === "account" ? "step" : undefined}
            className={
              stage === "account" ? "font-semibold text-foreground" : "text-muted-foreground"
            }
          >
            Owner account
          </li>
        </ol>
      )}
      <div className="mb-8">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-headline-large font-bold tracking-tight text-balance wrap-anywhere outline-none"
        >
          {state
            ? "Welcome back to your setup"
            : stage === "location"
              ? "Where will you serve?"
              : "Create your owner account"}
        </h1>
        <p className="mt-3 text-sm/6 text-muted-foreground">
          {state
            ? "Your saved details are ready whenever you are."
            : stage === "location"
              ? "A café, restaurant, food truck or street-food stall — start with where you do business."
              : "Next, we’ll help you set up your business, menu and tables."}
        </p>
      </div>
      {storageIssue && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertDescription>{storageIssue}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {state ? (
        <>
          <NativeM3Alert variant={"default"} role={"status"}>
            <NativeM3AlertTitle>{"Your setup is already saved"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              A setup for {state.owner.email} is saved in this browser. Continue where you left off.
            </NativeM3AlertDescription>
          </NativeM3Alert>
          <Button nativeButton={false} render={<Link href={ownerDestination(state)} />}>
            Continue your setup
            <Icon name="arrow_forward" aria-hidden="true" />
          </Button>
        </>
      ) : stage === "location" ? (
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!ready || pending) return;
            const next = validateBusinessLocale(country, currency);
            setErrors(next);
            if (Object.keys(next).length) {
              setSubmission((value) => value + 1);
              return;
            }
            openStage("account");
          }}
        >
          <FormValidationSummary errors={errors} prefix="signup" submission={submission} />
          <SignupLocationFields
            country={country}
            currency={currency}
            disabled={!ready || pending}
            errors={errors}
            onChange={(field, value) => {
              if (field === "country") setCountry(value);
              else setCurrency(value);
              clear(field);
            }}
          />
          <Button type="submit" disabled={!ready || pending}>
            Continue to owner account
            <Icon name="arrow_forward" aria-hidden="true" />
          </Button>
        </form>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
            <div className="min-w-0 flex-1 basis-44">
              <p className="text-label-large font-semibold wrap-anywhere">{countryLabel}</p>
              <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                {currencyLabel}
              </p>
            </div>
            <Button
              type="button"
              disabled={pending}
              onClick={() => openStage("location")}
              variant={"ghost"}
            >
              Change location
            </Button>
          </div>
          <AuthActionError message={error} />
          <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready || pending) return;
              const locationErrors = validateBusinessLocale(country, currency);
              const next = {
                ...locationErrors,
                ...validateOwnerSignup(name, email, password, confirmation),
              };
              setErrors(next);
              setError("");
              if (Object.keys(next).length) {
                if (Object.keys(locationErrors).length) {
                  setErrors(locationErrors);
                  setStage("location");
                  setOpening((value) => value + 1);
                }
                setSubmission((previous) => previous + 1);
                return;
              }
              try {
                ownerSetup.start(crypto.randomUUID(), name, email, { country, currency });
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
            <input type="hidden" name="country" value={country} />
            <input type="hidden" name="currency" value={currency} />
            <FormValidationSummary errors={errors} prefix="signup" submission={submission} />
            <AuthField id="signup-name" label="Owner full name" error={errors.name}>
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
              ></Input>
            </AuthField>
            <AuthField id="signup-email" label="Email address" error={errors.email}>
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
              ></Input>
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
              ></PasswordInput>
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
              ></PasswordInput>
            </AuthField>
            <Button type="submit" disabled={!ready || pending} aria-busy={pending}>
              {pending ? (
                "Continuing"
              ) : (
                <>
                  Create owner account
                  <Icon name="arrow_forward" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>
          <p className="mt-5 text-xs/5 text-muted-foreground">
            UI preview · Use a sample password. Passwords are validated and discarded; no real
            account or email is created.
          </p>
        </>
      )}
      <p className="mt-6 text-body-medium text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="inline-flex min-h-11 items-center rounded-full px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-xs/5 text-muted-foreground">
        Joining an existing team? Ask your business admin for your personal invitation link.
      </p>
    </>
  );
}
