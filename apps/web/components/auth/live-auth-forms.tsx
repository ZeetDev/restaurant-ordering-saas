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
  forgotPasswordAction,
  googleSignInAction,
  resendVerificationAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from "@/lib/auth/actions";
import { type AuthActionState } from "@/lib/auth/types";
import { validateBusinessLocale } from "@/lib/business-money";

import { SignupLocationFields } from "@/components/owner/signup-location-fields";

import { businessCountries } from "@/data/static/business-locales";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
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
}: {
  locale?: { country: string; currency: string };
  action: (data: FormData) => void;
  state: AuthActionState;
  pending: boolean;
  disabled: boolean;
}) {
  return (
    <form action={action}>
      {locale && (
        <>
          <input type="hidden" name="country" value={locale.country} />
          <input type="hidden" name="currency" value={locale.currency} />
        </>
      )}
      <AuthActionError key={state.submission} message={state.message ?? ""} />
      <Button type="submit" variant={"outline"} disabled={disabled || pending} aria-busy={pending}>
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
      <span>Or continue with email</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LiveAuthUnavailable({ message }: { message?: string }) {
  return (
    <NativeM3Alert variant={"tertiary"} role={"status"}>
      <NativeM3AlertTitle>{"Account access is temporarily unavailable"}</NativeM3AlertTitle>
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

export function LiveSignInForm({ configured = true, message }: LiveAuthProps) {
  const auth = useLiveAuth(signInAction);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [caps, setCaps] = useState(false);
  const busy = auth.pending || auth.googlePending;
  const errors = auth.state.errors ?? {};
  return (
    <>
      <AuthHeading
        title="Welcome back"
        description="Sign in to your restaurant. Your account opens the workspace assigned to you."
      />
      {!configured && <LiveAuthUnavailable />}
      <GoogleButtonForm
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
          prefix="live-sign-in"
          submission={auth.state.submission ?? 0}
        />
        <AuthField id="live-sign-in-email" label="Email address" error={errors.email}>
          <Input
            id="live-sign-in-email"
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
          type="submit"
          disabled={!configured || auth.googlePending || auth.pending}
          aria-busy={auth.pending}
        >
          {auth.pending ? (
            "Signing in"
          ) : (
            <>
              Sign in to workspace
              <Icon name="arrow_forward" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>
      <p className="mt-6 text-body-medium text-muted-foreground">
        Opening a new restaurant?{" "}
        <Link href="/sign-up" className={authLinkClass}>
          Create owner account
        </Link>
      </p>
      <p className="mt-5 flex items-start gap-2 text-xs/5 text-muted-foreground">
        <Icon name="shield_lock" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Use the email address on your restaurant account. Guests don’t need an account.
      </p>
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
      <>
        <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-primary">
          <Icon name="mail" aria-hidden="true" className="size-7" />
        </span>
        <AuthHeading
          title="Check your email"
          description="Follow the verification link to continue setting up your food business."
        />
        <NativeM3Alert variant={"info"} role={"status"}>
          <NativeM3AlertDescription>
            {auth.state.message ||
              "If this address can be registered, we’ll send a verification link. Check your inbox and spam folder."}
          </NativeM3AlertDescription>
        </NativeM3Alert>
        <p className="mt-5 text-body-medium text-muted-foreground">
          Already have an account?{" "}
          <Link href="/sign-in" className={authLinkClass}>
            Sign in
          </Link>
        </p>
        <p className="mt-4">
          <a href="/sign-up" className={authLinkClass}>
            Use another email
          </a>
        </p>
      </>
    );
  if (stage === "location")
    return (
      <>
        <p className="mb-5 text-body-small text-muted-foreground">Location · Owner account</p>
        <AuthHeading
          title="Where will you serve?"
          description="From a neighbourhood café to a street-food stall. Choose your country and the currency you use for your menu."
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
            onChange={(field, value) => {
              if (field === "country") setCountry(value);
              else setCurrency(value);
              setRegionErrors({});
            }}
          />
          <Button type="submit" disabled={!configured || busy}>
            Continue to owner account
            <Icon name="arrow_forward" aria-hidden="true" />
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
      <p className="mb-5 text-body-small text-muted-foreground">
        Location complete · Owner account
      </p>
      <AuthHeading
        title="Create your owner account"
        description="Your account comes first. Next, add your business details, build a menu and set up your tables."
      />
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
        <details
          className="rounded-md border border-border p-4"
          open={!!errors.country || !!errors.currency || undefined}
        >
          <summary className="min-h-11 cursor-pointer content-center text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {businessCountries.find((option) => option.value === country)?.label} · {currency} ·
            Change location
          </summary>
          <div className="mt-4 grid gap-5">
            <SignupLocationFields
              prefix="live-sign-up"
              country={country}
              currency={currency}
              errors={errors}
              disabled={!configured || busy}
              onChange={(field, value) =>
                field === "country" ? setCountry(value) : setCurrency(value)
              }
            />
          </div>
        </details>
        <AuthField id="live-sign-up-name" label="Owner full name" error={errors.name}>
          <Input
            id="live-sign-up-name"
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
          hint="Use 12–128 characters, with at least one letter and one number."
        >
          <PasswordInput
            id="live-sign-up-password"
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
          type="submit"
          disabled={!configured || auth.googlePending || auth.pending}
          aria-busy={auth.pending}
        >
          {auth.pending ? (
            "Creating account"
          ) : (
            <>
              Create owner account
              <Icon name="arrow_forward" aria-hidden="true" />
            </>
          )}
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
  const errors = state.errors ?? {};
  return (
    <>
      <AuthBackLink />
      <AuthHeading
        title={state.success ? "Check your email" : "Reset your password"}
        description={
          state.success
            ? "If an account matches this address, you’ll receive a password reset link."
            : "Enter your account email and we’ll send you a link to choose a new password."
        }
      />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback state={state} message={message} />
      {!state.success && (
        <form action={submit} noValidate className="grid gap-5">
          <FormValidationSummary
            errors={errors}
            prefix="live-recovery"
            submission={state.submission ?? 0}
          />
          <AuthField id="live-recovery-email" label="Email address" error={errors.email}>
            <Input
              id="live-recovery-email"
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
            ></Input>
          </AuthField>
          <Button type="submit" disabled={!configured || pending} aria-busy={pending}>
            {pending ? (
              "Requesting reset link"
            ) : (
              <>
                Send reset link
                <Icon name="arrow_forward" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      )}
      {state.success && (
        <p className="mt-5 text-body-medium text-muted-foreground">
          Check your spam folder too. Use the most recent link, and open it in the browser where you
          want to sign in.
        </p>
      )}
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
  return (
    <>
      <AuthHeading
        title={state.success ? "Password updated" : "Choose a new password"}
        description={
          state.success
            ? "Your account password has been changed. Sign in with your new password to continue."
            : "Use a new password that you don’t use for other accounts."
        }
      />
      {!configured && <LiveAuthUnavailable />}
      {!sessionReady && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"Open a current reset link"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            This reset link is unavailable or has expired. Request a new link to continue.
            <Link href="/forgot-password" className={authLinkClass}>
              Request a reset link
            </Link>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <ActionFeedback state={state} message={message} />
      {state.success ? (
        <Button nativeButton={false} render={<Link href="/sign-in" />}>
          Back to sign in
        </Button>
      ) : (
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
            hint="Use 12–128 characters, with at least one letter and one number."
          >
            <PasswordInput
              id="live-reset-password"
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
            ></PasswordInput>
          </AuthField>
          <AuthField
            id="live-reset-confirmation"
            label="Confirm new password"
            error={errors.confirmation}
          >
            <PasswordInput
              id="live-reset-confirmation"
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
            ></PasswordInput>
          </AuthField>
          <Button type="submit" disabled={unavailable || pending} aria-busy={pending}>
            {pending ? (
              "Updating password"
            ) : (
              <>
                Update password
                <Icon name="arrow_forward" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      )}
      {!state.success && (
        <p className="mt-5">
          <Link href="/sign-in" className={authLinkClass}>
            Back to sign in
          </Link>
        </p>
      )}
    </>
  );
}

export function LiveVerifyEmailForm({ configured = true, message }: LiveAuthProps) {
  const [state, submit, pending] = useActionState(resendVerificationAction, initialState);
  const [email, setEmail] = useState("");
  const errors = state.errors ?? {};
  return (
    <>
      <AuthBackLink />
      <AuthHeading
        title="Verify your email"
        description="Open the latest confirmation link in your email to finish account verification. Need another link? Enter the email you registered with."
      />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback state={state} message={message} />
      <form action={submit} noValidate className="grid gap-5">
        <FormValidationSummary
          errors={errors}
          prefix="live-verify"
          submission={state.submission ?? 0}
        />
        <AuthField id="live-verify-email" label="Email address" error={errors.email}>
          <Input
            id="live-verify-email"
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
          ></Input>
        </AuthField>
        <Button type="submit" disabled={!configured || pending} aria-busy={pending}>
          {pending ? (
            "Requesting verification email"
          ) : (
            <>
              Send verification email
              <Icon name="arrow_forward" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>
      <p className="mt-5 text-body-medium text-muted-foreground">
        Check your spam folder and use the most recent email. Already verified?{" "}
        <Link href="/sign-in" className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </>
  );
}
