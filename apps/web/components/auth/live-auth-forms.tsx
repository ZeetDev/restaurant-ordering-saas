"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";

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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";

import {
  forgotPasswordAction,
  googleSignInAction,
  resendVerificationAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from "@/lib/auth/actions";
import { type AuthActionState } from "@/lib/auth/types";
import { validateBusinessLocale } from "@/lib/business-money";

import { CountryFlag, SignupLocationFields } from "@/components/owner/signup-location-fields";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthInboxButton } from "./auth-inbox-button";
import { AuthResult } from "./auth-interactions";
import { AuthResendButton } from "./auth-resend-button";
import { AuthBackLink, AuthHeading } from "./auth-shell";

type LiveAuthProps = { configured?: boolean; message?: string };
type AuthAction = (state: AuthActionState, data: FormData) => Promise<AuthActionState>;
const initialState: AuthActionState = { submission: 0 };
const authLinkClass =
  "inline-flex min-h-11 items-center rounded-full px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

function useLiveAuth(action: AuthAction) {
  const [state, submit, pending] = useActionState(action, initialState);
  const [googleState, googleSubmit, googlePending] = useActionState(
    googleSignInAction,
    initialState,
  );
  return { state, submit, pending, googleState, googleSubmit, googlePending };
}

function GoogleButtonForm({
  action,
  state,
  pending,
  disabled,
  locale,
  next = "/workspace",
}: {
  next?: string;
  locale?: { country: string; currency: string };
  action: (data: FormData) => void;
  state: AuthActionState;
  pending: boolean;
  disabled: boolean;
}) {
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="next" value={next} />
      {locale && (
        <>
          <input type="hidden" name="country" value={locale.country} />
          <input type="hidden" name="currency" value={locale.currency} />
        </>
      )}
      <AuthActionError key={state.submission} message={state.message ?? ""} />
      <Button
        size="md"
        type="submit"
        variant={"outline"}
        disabled={disabled || pending}
        aria-busy={pending}
      >
        {pending ? (
          "Opening Google"
        ) : (
          <>
            <Image
              src="/images/auth/google-g.png"
              width={20}
              height={20}
              alt=""
              className="size-5"
            />
            Continue with Google
          </>
        )}
      </Button>
    </form>
  );
}

function EmailDivider() {
  return (
    <div className="my-6 flex items-center gap-4 text-body-small text-muted-foreground">
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <span>or use email</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LiveAuthUnavailable({ message }: { message?: string }) {
  return (
    <NativeM3Alert variant={"tertiary"} role={"status"}>
      <NativeM3AlertTitle>{"Sign-in is unavailable"}</NativeM3AlertTitle>
      <NativeM3AlertDescription>
        {message || "We can’t connect to account services right now. Please try again later."}
      </NativeM3AlertDescription>
    </NativeM3Alert>
  );
}

function ActionFeedback({ state, message }: { state: AuthActionState; message?: string }) {
  if (state.success && state.message)
    return (
      <NativeM3Alert key={state.submission} variant={"default"} role={"status"}>
        <NativeM3AlertDescription>{state.message}</NativeM3AlertDescription>
      </NativeM3Alert>
    );
  return <AuthActionError key={state.submission} message={state.message ?? message ?? ""} />;
}

export function LiveSignInForm({
  configured = true,
  message,
  next = "/workspace",
}: LiveAuthProps & { next?: string }) {
  const auth = useLiveAuth(signInAction);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [caps, setCaps] = useState(false);
  const busy = auth.pending || auth.googlePending;
  const errors = auth.state.errors ?? {};
  return (
    <>
      <AuthHeading title="Welcome back" />
      {!configured && <LiveAuthUnavailable />}
      <GoogleButtonForm
        next={next}
        action={auth.googleSubmit}
        state={auth.googleState}
        pending={auth.googlePending}
        disabled={!configured || busy}
      />
      <EmailDivider />
      <ActionFeedback state={auth.state} message={message} />
      <form action={auth.submit} noValidate className="grid gap-5">
        <input type="hidden" name="next" value={next} />
        <FormValidationSummary
          errors={errors}
          prefix="live-sign-in"
          submission={auth.state.submission ?? 0}
        />
        <AuthField id="live-sign-in-email" label="Email address" error={errors.email}>
          <Input
            id="live-sign-in-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("live-sign-in-email", errors.email)}
          ></Input>
        </AuthField>
        <AuthField id="live-sign-in-password" label="Password" error={errors.password}>
          <PasswordInput
            id="live-sign-in-password"
            placeholder="e.g. RiverTable2026!"
            name="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
            onBlur={() => setCaps(false)}
            disabled={!configured || busy}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("live-sign-in-password", errors.password)}
          ></PasswordInput>
        </AuthField>
        {caps && (
          <p className="text-body-small text-on-tertiary-container" role="status">
            Caps Lock is on.
          </p>
        )}
        <div className="-mt-2 flex justify-end">
          <Link className={authLinkClass} href="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <Button
          size="md"
          type="submit"
          disabled={!configured || auth.googlePending || auth.pending}
          aria-busy={auth.pending}
        >
          {auth.pending ? "Signing in" : <>Sign in</>}
        </Button>
      </form>
      <p className="mt-6 text-body-medium text-muted-foreground">
        New here?{" "}
        <Link href="/sign-up" className={authLinkClass}>
          Create account
        </Link>
      </p>
      <div className="text-body-small text-on-surface-variant">
        Email not verified?{" "}
        <Link href="/verify-email" className={authLinkClass}>
          Send a new link
        </Link>
      </div>
    </>
  );
}

export function LiveSignUpForm({ configured = true, message }: LiveAuthProps) {
  const auth = useLiveAuth(signUpAction);
  const [stage, setStage] = useState<"location" | "account">("location");
  const [country, setCountry] = useState("");
  const [currency, setCurrency] = useState("");
  const [regionErrors, setRegionErrors] = useState<Record<string, string>>({});
  const [regionSubmission, setRegionSubmission] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const busy = auth.pending || auth.googlePending;
  const errors = auth.state.errors ?? {};
  if (auth.state.success)
    return (
      <AuthResult>
        <LiveVerifyEmailForm initialEmail={email} linkRequested configured={configured} />
      </AuthResult>
    );
  if (stage === "location")
    return (
      <>
        <p className="mb-5 text-body-small text-muted-foreground">Step 1 of 2</p>
        <AuthHeading
          title="Where will you serve?"
          description="Choose your country. We’ll suggest the currency."
        />
        {!configured && <LiveAuthUnavailable />}
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!configured || busy) return;
            const next = validateBusinessLocale(country, currency);
            setRegionErrors(next);
            setRegionSubmission((value) => value + 1);
            if (!Object.keys(next).length) {
              setStage("account");
              requestAnimationFrame(() => document.getElementById("live-sign-up-name")?.focus());
            }
          }}
        >
          <FormValidationSummary
            errors={regionErrors}
            prefix="live-sign-up"
            submission={regionSubmission}
          />
          <SignupLocationFields
            prefix="live-sign-up"
            country={country}
            currency={currency}
            errors={regionErrors}
            disabled={!configured || busy}
            onChange={(locale) => {
              setCountry(locale.country);
              setCurrency(locale.currency);
              setRegionErrors({});
            }}
          />
          <Button size="md" type="submit" disabled={!configured || busy}>
            Continue
          </Button>
        </form>
        <p className="mt-6 text-body-medium text-muted-foreground">
          Already have an account?{" "}
          <Link href="/sign-in" className={authLinkClass}>
            Sign in
          </Link>
        </p>
      </>
    );
  return (
    <>
      <p className="mb-5 text-body-small text-muted-foreground">Step 2 of 2</p>
      <AuthHeading title="Create your account" />
      {!configured && <LiveAuthUnavailable />}
      <GoogleButtonForm
        locale={{ country, currency }}
        action={auth.googleSubmit}
        state={auth.googleState}
        pending={auth.googlePending}
        disabled={!configured || busy}
      />
      <EmailDivider />
      <ActionFeedback state={auth.state} message={message} />
      <form action={auth.submit} noValidate className="grid gap-5">
        <FormValidationSummary
          errors={errors}
          prefix="live-sign-up"
          submission={auth.state.submission ?? 0}
        />
        {errors.country || errors.currency ? (
          <SignupLocationFields
            prefix="live-sign-up"
            country={country}
            currency={currency}
            errors={errors}
            disabled={!configured || busy}
            onChange={(locale) => {
              setCountry(locale.country);
              setCurrency(locale.currency);
            }}
          />
        ) : (
          <>
            <input type="hidden" name="country" value={country} />
            <input type="hidden" name="currency" value={currency} />
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 text-body-small text-on-surface-variant">
          <div className="flex min-w-0 items-center gap-3">
            <CountryFlag country={country} />
            <div className="min-w-0">
              <p className="text-label-large wrap-anywhere">
                {businessCountries.find((option) => option.value === country)?.label}
              </p>
              <p className="mt-1 wrap-anywhere">
                {businessCurrencies
                  .find((option) => option.value === currency)
                  ?.label.replace(/^[A-Z]{3} · /, "")}
              </p>
            </div>
          </div>
          <Button
            size="icon"
            aria-label="Change location"
            title="Change location"
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => setStage("location")}
          >
            <Icon name="edit" aria-hidden="true" />
          </Button>
        </div>
        <AuthField id="live-sign-up-name" label="Your name" error={errors.name}>
          <Input
            id="live-sign-up-name"
            placeholder="e.g. Alex Morgan"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.name}
            aria-describedby={fieldDescription("live-sign-up-name", errors.name)}
          ></Input>
        </AuthField>
        <AuthField id="live-sign-up-email" label="Email address" error={errors.email}>
          <Input
            id="live-sign-up-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("live-sign-up-email", errors.email)}
          ></Input>
        </AuthField>
        <AuthField
          id="live-sign-up-password"
          label="Password"
          error={errors.password}
          hint="At least 12 characters, including a letter and a number."
        >
          <PasswordInput
            id="live-sign-up-password"
            placeholder="e.g. RiverTable2026!"
            name="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("live-sign-up-password", errors.password, true)}
          ></PasswordInput>
        </AuthField>
        <AuthField
          id="live-sign-up-confirmation"
          label="Confirm password"
          error={errors.confirmation}
        >
          <PasswordInput
            id="live-sign-up-confirmation"
            placeholder="e.g. RiverTable2026!"
            name="confirmation"
            visibilityLabel="password confirmation"
            autoComplete="new-password"
            required
            maxLength={128}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("live-sign-up-confirmation", errors.confirmation)}
          ></PasswordInput>
        </AuthField>
        <Button
          size="md"
          type="submit"
          disabled={!configured || auth.googlePending || auth.pending}
          aria-busy={auth.pending}
        >
          {auth.pending ? "Creating account" : <>Create account</>}
        </Button>
      </form>
      <p className="mt-6 text-body-medium text-muted-foreground">
        Already registered?{" "}
        <Link href="/sign-in" className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </>
  );
}

export function LiveForgotPasswordForm({ configured = true, message }: LiveAuthProps) {
  const [state, submit, pending] = useActionState(forgotPasswordAction, initialState);
  const [email, setEmail] = useState("");
  const [editingSubmission, setEditingSubmission] = useState<number | null>(null);
  const errors = state.errors ?? {};
  if (state.success && editingSubmission !== state.submission)
    return (
      <AuthResult>
        <AuthBackLink />
        <AuthHeading
          title="Check your email"
          description="If an account matches this address, you’ll get a password reset link."
        />
        <AuthField id="live-recovery-sent-email" label="Email address">
          <InputGroup>
            <InputGroupInput id="live-recovery-sent-email" value={email} readOnly title={email} />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label="Change email address"
                title="Change email address"
                disabled={pending}
                onClick={() => {
                  setEditingSubmission(state.submission ?? 0);
                  requestAnimationFrame(() =>
                    document.getElementById("live-recovery-email")?.focus(),
                  );
                }}
              >
                <Icon name="edit" aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </AuthField>
        <form action={submit} className="grid gap-3">
          <input type="hidden" name="email" value={email} />
          <AuthInboxButton email={email} />
          <AuthResendButton
            type="submit"
            retryAt={state.retryAt}
            pending={pending}
            disabled={!configured}
          />
        </form>
      </AuthResult>
    );
  return (
    <>
      <AuthBackLink />
      <AuthHeading
        icon="key"
        title="Forgot password?"
        description="We’ll email you a link to reset it."
      />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback
        state={{ ...state, success: false, message: state.success ? undefined : state.message }}
        message={message}
      />
      <form action={submit} noValidate className="grid gap-5">
        <FormValidationSummary
          errors={errors}
          prefix="live-recovery"
          submission={state.submission ?? 0}
        />
        <AuthField id="live-recovery-email" label="Email address" error={errors.email}>
          <Input
            id="live-recovery-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!configured || pending}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("live-recovery-email", errors.email)}
          />
        </AuthField>
        <Button size="md" type="submit" disabled={!configured || pending} aria-busy={pending}>
          {pending ? "Sending link…" : "Send reset link"}
        </Button>
      </form>
    </>
  );
}

export function LiveResetPasswordForm({
  configured = true,
  message,
  sessionReady = true,
}: LiveAuthProps & { sessionReady?: boolean }) {
  const [state, submit, pending] = useActionState(updatePasswordAction, initialState);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const errors = state.errors ?? {};
  const unavailable = !configured || !sessionReady;
  if (state.success)
    return (
      <AuthResult>
        <AuthHeading icon="check" title="Password updated" />
        <div className="grid">
          <Button size="md" nativeButton={false} render={<Link href="/workspace" />}>
            Continue to restaurant
          </Button>
        </div>
      </AuthResult>
    );
  if (!sessionReady)
    return (
      <>
        <AuthHeading
          icon="key"
          title="Get a new reset link"
          description="This link is missing or has expired."
        />
        <div className="grid">
          <Button size="md" nativeButton={false} render={<Link href="/forgot-password" />}>
            Send a new link
          </Button>
        </div>
        <AuthBackLink />
      </>
    );
  return (
    <>
      <AuthHeading icon="lock" title="Choose a new password" />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback state={state} message={message} />
      <form action={submit} noValidate className="grid gap-5">
        <FormValidationSummary
          errors={errors}
          prefix="live-reset"
          submission={state.submission ?? 0}
        />
        <AuthField
          id="live-reset-password"
          label="New password"
          error={errors.password}
          hint="At least 12 characters, including a letter and a number."
        >
          <PasswordInput
            id="live-reset-password"
            placeholder="e.g. RiverTable2026!"
            name="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={unavailable || pending}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("live-reset-password", errors.password, true)}
          />
        </AuthField>
        <AuthField
          id="live-reset-confirmation"
          label="Confirm new password"
          error={errors.confirmation}
        >
          <PasswordInput
            id="live-reset-confirmation"
            placeholder="e.g. RiverTable2026!"
            name="confirmation"
            visibilityLabel="password confirmation"
            autoComplete="new-password"
            required
            maxLength={128}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={unavailable || pending}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("live-reset-confirmation", errors.confirmation)}
          />
        </AuthField>
        <Button size="md" type="submit" disabled={unavailable || pending} aria-busy={pending}>
          {pending ? "Updating password…" : "Save new password"}
        </Button>
      </form>
      <AuthBackLink />
    </>
  );
}

export function LiveVerifyEmailForm({
  configured = true,
  message,
  initialEmail = "",
  linkRequested = false,
}: LiveAuthProps & { initialEmail?: string; linkRequested?: boolean }) {
  const [state, submit, pending] = useActionState(resendVerificationAction, initialState);
  const [email, setEmail] = useState(initialEmail);
  const errors = state.errors ?? {};
  const sent = state.success || (linkRequested && !state.message && !state.errors);
  return (
    <>
      <AuthHeading
        icon="mail"
        title={sent ? "Check your email" : "Verify your email"}
        description={
          sent
            ? "Open the verification link in your email to continue."
            : "We’ll send a verification link to your account email."
        }
      />
      {!configured && <LiveAuthUnavailable />}
      {sent && <p className="text-body-large wrap-anywhere">{email}</p>}
      <ActionFeedback state={state} message={message} />
      <form action={submit} noValidate className="grid gap-5">
        <FormValidationSummary
          errors={errors}
          prefix="live-verify"
          submission={state.submission ?? 0}
        />
        {sent ? (
          <input type="hidden" name="email" value={email} />
        ) : (
          <AuthField id="live-verify-email" label="Email address" error={errors.email}>
            <Input
              id="live-verify-email"
              placeholder="alex@example.com"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={120}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={!configured || pending}
              aria-invalid={!!errors.email}
              aria-describedby={fieldDescription("live-verify-email", errors.email)}
            />
          </AuthField>
        )}
        <Button
          size="md"
          type="submit"
          variant={sent ? "outline" : "default"}
          disabled={!configured || pending}
          aria-busy={pending}
        >
          {pending ? "Sending link…" : sent ? "Send link again" : "Send verification link"}
        </Button>
      </form>
      <p className="text-body-small text-on-surface-variant">
        {sent
          ? "Can’t find it? Check spam or request a new link."
          : "Already verified? You can sign in."}
      </p>
      <div className="grid gap-2">
        <Button
          size="md"
          variant={sent ? "default" : "ghost"}
          nativeButton={false}
          render={<Link href="/sign-in" />}
        >
          <Icon name="arrow_back" data-icon="inline-start" aria-hidden="true" />
          Back to sign in
        </Button>
        {linkRequested && (
          <Button variant="ghost" nativeButton={false} render={<a href="/sign-up" />}>
            Use another email
          </Button>
        )}
      </div>
    </>
  );
}
