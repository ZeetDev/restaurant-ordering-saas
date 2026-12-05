"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  forgotPasswordAction,
  googleSignInAction,
  resendVerificationAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from "@/lib/auth/actions";
import { type AuthActionState } from "@/lib/auth/types";

import { AuthValidationSummary as FormValidationSummary } from "@/components/auth/auth-snackbar";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthInboxButton } from "./auth-inbox-button";
import { AuthResult } from "./auth-interactions";
import { AuthResendButton } from "./auth-resend-button";
import { AuthBackLink, AuthHeading } from "./auth-shell";
import { AuthNotice } from "./auth-snackbar";

type LiveAuthProps = { configured?: boolean; message?: string; local?: boolean; api?: boolean };
type AuthAction = (state: AuthActionState, data: FormData) => Promise<AuthActionState>;
const initialState: AuthActionState = { submission: 0 };
const authLinkClass = "inline-flex min-h-11 items-center rounded-full px-2";

/** Only a successful server action can confirm an outcome. */
function useAuthSuccess(state: AuthActionState) {
  const handled = useRef(0);
  useEffect(() => {
    const revision = state.submission ?? 0;
    if (!state.success || revision <= handled.current) return;
    handled.current = revision;
    hapticFeedback("success");
    if (state.destination) window.location.replace(state.destination);
  }, [state.destination, state.success, state.submission]);
}

function useLiveAuth(action: AuthAction) {
  const [state, submit, pending] = useActionState(action, initialState);
  useAuthSuccess(state);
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
    <form action={action} onSubmit={() => hapticFeedback("tap")} className="grid gap-3">
      <input type="hidden" name="next" value={next} />
      {locale && (
        <>
          <input type="hidden" name="country" value={locale.country} />
          <input type="hidden" name="currency" value={locale.currency} />
        </>
      )}
      <AuthActionError revision={state.submission} message={state.message ?? ""} />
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
    <div className="my-6 flex items-center gap-4">
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <Typography as="span" variant="Caption" tone="muted">
        or use email
      </Typography>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LiveAuthUnavailable({ message }: { message?: string }) {
  return (
    <AuthNotice
      type="warning"
      message={message || "Account services unavailable. Try again later."}
    />
  );
}

function ActionFeedback({ state, message }: { state: AuthActionState; message?: string }) {
  if (state.success && state.message)
    return <AuthNotice type="success" message={state.message} revision={state.submission} />;
  return <AuthActionError revision={state.submission} message={state.message ?? message ?? ""} />;
}

export function LiveSignInForm({
  configured = true,
  message,
  next = "/workspace",
  local = false,
  api = false,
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
      {!local && (
        <>
          <GoogleButtonForm
            next={next}
            action={auth.googleSubmit}
            state={auth.googleState}
            pending={auth.googlePending}
            disabled={!configured || busy}
          />
          <EmailDivider />
        </>
      )}
      <ActionFeedback state={auth.state} message={message} />
      <form
        action={auth.submit}
        onSubmit={() => hapticFeedback("tap")}
        noValidate
        className="grid gap-5"
      >
        <input type="hidden" name="next" value={next} />
        <FormValidationSummary
          errors={errors}
          prefix="live-sign-in"
          submission={auth.state.submission ?? 0}
        />
        <AuthField
          id="live-sign-in-email"
          label={local ? "Email or staff username" : "Email address"}
          error={errors.email}
        >
          <Input
            leftIcon={<Icon name="mail" />}
            id="live-sign-in-email"
            placeholder={local ? "alex.84b1c903 or alex@example.com" : "alex@example.com"}
            name="email"
            type={local ? "text" : "email"}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={api ? 254 : 120}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.email}
            aria-describedby={fieldDescription("live-sign-in-email", errors.email)}
          ></Input>
        </AuthField>
        <AuthField id="live-sign-in-password" label="Password" error={errors.password}>
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="live-sign-in-password"
            placeholder={api ? "Your password" : "RiverTable2026!"}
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
        {caps && <AuthNotice type="warning" message="Caps Lock is on." />}
        <div className="-mt-2 flex justify-end">
          <Typography
            as={Link}
            variant="S3"
            tone="link"
            className={authLinkClass}
            href="/forgot-password"
          >
            Forgot password?
          </Typography>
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
      {local && (
        <Typography variant="B2" tone="muted" className="mt-6">
          Staff can use the sign-in details shared by their owner, or activate through their
          invitation email.
        </Typography>
      )}
      <Typography variant="B2" tone="muted" className="mt-6">
        New here?{" "}
        <Typography as={Link} variant="S3" tone="link" href="/sign-up" className={authLinkClass}>
          Create account
        </Typography>
      </Typography>
      {!local && (
        <Typography variant="B2" tone="muted">
          Email not verified?{" "}
          <Typography
            as={Link}
            variant="S3"
            tone="link"
            href="/verify-email"
            className={authLinkClass}
          >
            Send a new link
          </Typography>
        </Typography>
      )}
    </>
  );
}

export function LiveSignUpForm({
  configured = true,
  message,
  local = false,
  api = false,
}: LiveAuthProps) {
  const auth = useLiveAuth(signUpAction);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const busy = auth.pending || auth.googlePending;
  const errors = auth.state.errors ?? {};
  if (auth.state.success && !local)
    return (
      <AuthResult>
        <LiveVerifyEmailForm api={api} initialEmail={email} linkRequested configured={configured} />
      </AuthResult>
    );
  return (
    <>
      <AuthHeading title="Create your account" />
      {!configured && <LiveAuthUnavailable />}
      {!local && (
        <>
          <GoogleButtonForm
            action={auth.googleSubmit}
            state={auth.googleState}
            pending={auth.googlePending}
            disabled={!configured || busy}
          />
          <EmailDivider />
        </>
      )}
      <ActionFeedback state={auth.state} message={message} />
      <form
        action={auth.submit}
        onSubmit={() => hapticFeedback("tap")}
        noValidate
        className="grid gap-5"
      >
        <FormValidationSummary
          errors={errors}
          prefix="live-sign-up"
          submission={auth.state.submission ?? 0}
        />
        <AuthField id="live-sign-up-name" label="Your name" error={errors.name}>
          <Input
            leftIcon={<Icon name="person" />}
            id="live-sign-up-name"
            placeholder="Alex Morgan"
            name="name"
            autoComplete="name"
            required
            maxLength={api ? 100 : 80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!configured || busy}
            aria-invalid={!!errors.name}
            aria-describedby={fieldDescription("live-sign-up-name", errors.name)}
          ></Input>
        </AuthField>
        <AuthField id="live-sign-up-email" label="Email address" error={errors.email}>
          <Input
            leftIcon={<Icon name="mail" />}
            id="live-sign-up-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={api ? 254 : 120}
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
          hint={api ? "8–128 characters." : "12–128 characters with a letter and number."}
        >
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="live-sign-up-password"
            placeholder={api ? "Your password" : "RiverTable2026!"}
            name="password"
            autoComplete="new-password"
            required
            minLength={api ? 8 : 12}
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
            leftIcon={<Icon name="lock" />}
            id="live-sign-up-confirmation"
            placeholder={api ? "Your password" : "RiverTable2026!"}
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
      <Typography variant="B2" tone="muted" className="mt-6">
        Already registered?{" "}
        <Typography as={Link} variant="S3" tone="link" href="/sign-in" className={authLinkClass}>
          Sign in
        </Typography>
      </Typography>
    </>
  );
}

export function LiveForgotPasswordForm({ configured = true, message, api = false }: LiveAuthProps) {
  const [state, submit, pending] = useActionState(forgotPasswordAction, initialState);
  useAuthSuccess(state);
  const [email, setEmail] = useState("");
  const [editingSubmission, setEditingSubmission] = useState<number | null>(null);
  const errors = state.errors ?? {};
  if (state.success && editingSubmission !== state.submission)
    return (
      <AuthResult>
        <AuthBackLink />
        <AuthHeading
          title="Check your email"
          description="If an account matches, you’ll receive a password reset link."
        />
        <AuthField id="live-recovery-sent-email" label="Email address">
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <Icon name="mail" />
            </InputGroupAddon>
            <IconTooltip
              icon="mail"
              label={email}
              render={
                <InputGroupInput
                  id="live-recovery-sent-email"
                  data-slot="input-group-control"
                  value={email}
                  readOnly
                />
              }
            />
            <InputGroupAddon align="inline-end">
              <IconTooltip
                icon="edit"
                label="Change email address"
                render={
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Change email address"
                    disabled={pending}
                    onClick={() => {
                      hapticFeedback("selection");
                      setEditingSubmission(state.submission ?? 0);
                      requestAnimationFrame(() =>
                        document.getElementById("live-recovery-email")?.focus(),
                      );
                    }}
                  >
                    <Icon name="edit" aria-hidden="true" />
                  </InputGroupButton>
                }
              />
            </InputGroupAddon>
          </InputGroup>
        </AuthField>
        <form action={submit} onSubmit={() => hapticFeedback("tap")} className="grid gap-3">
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
      <AuthHeading icon="key" title="Forgot password?" description="Get a reset link by email." />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback
        state={{ ...state, success: false, message: state.success ? undefined : state.message }}
        message={message}
      />
      <form
        action={submit}
        onSubmit={() => hapticFeedback("tap")}
        noValidate
        className="grid gap-5"
      >
        <FormValidationSummary
          errors={errors}
          prefix="live-recovery"
          submission={state.submission ?? 0}
        />
        <AuthField id="live-recovery-email" label="Email address" error={errors.email}>
          <Input
            leftIcon={<Icon name="mail" />}
            id="live-recovery-email"
            placeholder="alex@example.com"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={api ? 254 : 120}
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
  api = false,
  localLink,
}: LiveAuthProps & {
  sessionReady?: boolean;
  localLink?: { kind: "invite" | "reset"; token: string };
}) {
  const [state, submit, pending] = useActionState(updatePasswordAction, initialState);
  useAuthSuccess(state);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const errors = state.errors ?? {};
  const unavailable = !configured || !sessionReady;
  if (state.success && !localLink)
    return (
      <AuthResult>
        <AuthHeading icon="check" title="Password updated" />
        <div className="grid">
          <Button
            size="md"
            nativeButton={false}
            render={<Link href={api ? "/sign-in" : "/workspace"} />}
          >
            {api ? "Sign in" : "Continue to restaurant"}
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
      <AuthHeading
        icon="lock"
        title={localLink?.kind === "invite" ? "Set up your staff account" : "Choose a new password"}
      />
      {!configured && <LiveAuthUnavailable />}
      <ActionFeedback state={state} message={message} />
      <form
        action={submit}
        onSubmit={() => hapticFeedback("tap")}
        noValidate
        className="grid gap-5"
      >
        {localLink && (
          <>
            <input type="hidden" name="token" value={localLink.token} />
            <input type="hidden" name="kind" value={localLink.kind} />
          </>
        )}
        <FormValidationSummary
          errors={errors}
          prefix="live-reset"
          submission={state.submission ?? 0}
        />
        <AuthField
          id="live-reset-password"
          label="New password"
          error={errors.password}
          hint={api ? "8–128 characters." : "12–128 characters with a letter and number."}
        >
          <PasswordInput
            leftIcon={<Icon name="lock" />}
            id="live-reset-password"
            placeholder={api ? "Your password" : "RiverTable2026!"}
            name="password"
            autoComplete="new-password"
            required
            minLength={api ? 8 : 12}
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
            leftIcon={<Icon name="lock" />}
            id="live-reset-confirmation"
            placeholder={api ? "Your password" : "RiverTable2026!"}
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
  api = false,
  linkRequested = false,
}: LiveAuthProps & { initialEmail?: string; linkRequested?: boolean }) {
  const [state, submit, pending] = useActionState(resendVerificationAction, initialState);
  const [email, setEmail] = useState(initialEmail);
  const errors = state.errors ?? {};
  const sent = state.success || (linkRequested && (api || (!state.message && !state.errors)));
  return (
    <>
      <AuthHeading
        icon="mail"
        title={sent ? "Check your email" : "Verify your email"}
        description={
          sent
            ? api && !linkRequested
              ? "If verification is needed, you’ll receive a link."
              : "Open the verification link in your inbox."
            : "Get a verification link by email."
        }
      />
      {!configured && <LiveAuthUnavailable />}
      {sent && <Typography className="wrap-anywhere">{email}</Typography>}
      <ActionFeedback state={state} message={message} />
      <form
        action={submit}
        onSubmit={() => hapticFeedback("tap")}
        noValidate
        className="grid gap-5"
      >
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
              leftIcon={<Icon name="mail" />}
              id="live-verify-email"
              placeholder="alex@example.com"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={api ? 254 : 120}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={!configured || pending}
              aria-invalid={!!errors.email}
              aria-describedby={fieldDescription("live-verify-email", errors.email)}
            />
          </AuthField>
        )}
        {api && sent ? (
          <AuthResendButton
            type="submit"
            retryAt={state.retryAt}
            pending={pending}
            disabled={!configured}
          />
        ) : (
          <Button
            size="md"
            type="submit"
            variant={sent ? "outline" : "default"}
            disabled={!configured || pending}
            aria-busy={pending}
          >
            {pending ? "Sending link…" : sent ? "Send link again" : "Send verification link"}
          </Button>
        )}
      </form>
      <Typography variant="Caption" tone="muted">
        {sent ? "No email? Check spam or resend." : "Already verified? You can sign in."}
      </Typography>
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
