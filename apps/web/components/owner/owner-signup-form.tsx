"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";

import { validateLiveCredentials } from "@/lib/auth/validation";
import { validateBusinessLocale } from "@/lib/business-money";

import { AuthActionError, AuthField, fieldDescription } from "@/components/auth/auth-field";
import { GooglePreviewButton } from "@/components/auth/google-preview-button";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";

import { OwnerVerification } from "./owner-verification";
import { CountryFlag, SignupLocationFields } from "./signup-location-fields";

export function OwnerSignupForm() {
  const [verification, setVerification] = useState(false);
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
  const currencyLabel = businessCurrencies
    .find((option) => option.value === currency)
    ?.label.replace(/^[A-Z]{3} · /, "");
  if (verification) return <OwnerVerification initialEmail={email} linkRequested />;
  return (
    <>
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
      <div className="mb-8">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-headline-large text-balance wrap-anywhere outline-none"
        >
          {stage === "location" ? "Where will you serve?" : "Create your account"}
        </h1>
        {stage === "location" && (
          <p className="mt-2 text-body-medium text-on-surface-variant">
            Choose your country. We’ll suggest the currency.
          </p>
        )}
      </div>
      {stage === "location" ? (
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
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

            errors={errors}
            onChange={(locale) => {
              setCountry(locale.country);
              setCurrency(locale.currency);
              clear("country");
              clear("currency");
            }}
          />
          <Button size="md" type="submit">
            Continue
          </Button>
        </form>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
            <div className="flex min-w-0 flex-1 basis-44 items-center gap-3">
              <CountryFlag country={country} />
              <div className="min-w-0">
                <p className="text-label-large font-semibold wrap-anywhere">{countryLabel}</p>
                <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                  {currencyLabel}
                </p>
              </div>
            </div>
            <Button
              size="icon"
              aria-label="Change location"
              title="Change location"
              type="button"
              onClick={() => openStage("location")}
              variant="ghost"
            >
              <Icon name="edit" aria-hidden="true" />
            </Button>
          </div>
          <GooglePreviewButton />
          <AuthActionError message={error} />
          <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              const locationErrors = validateBusinessLocale(country, currency);
              const next = {
                ...locationErrors,
                ...validateLiveCredentials({ name, email, password, confirmation }, "sign-up"),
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
              setPassword("");
              setConfirmation("");
              setVerification(true);
            }}
          >
            <input type="hidden" name="country" value={country} />
            <input type="hidden" name="currency" value={currency} />
            <FormValidationSummary errors={errors} prefix="signup" submission={submission} />
            <AuthField id="signup-name" label="Your name" error={errors.name}>
              <Input
                id="signup-name"
                placeholder="e.g. Alex Morgan"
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
              hint="At least 12 characters, including a letter and a number."
            >
              <PasswordInput
                id="signup-password"
                placeholder="e.g. RiverTable2026!"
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
                placeholder="e.g. RiverTable2026!"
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
    </>
  );
}
