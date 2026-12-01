"use client";

import { useEffect, useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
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

import { validateLiveCredentials } from "@/lib/auth/validation";

import { AuthValidationSummary as FormValidationSummary } from "@/components/auth/auth-snackbar";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthInboxButton } from "./auth-inbox-button";
import { AuthResendButton } from "./auth-resend-button";
import { AuthBackLink, AuthHeading } from "./auth-shell";

/** UI-only email-link steps. Backend integration must own sending and link validation. */
export function PasswordRecoveryForm({
  kind = "recovery",
  initialEmail = "",
  linkRequested = false,
}: {
  kind?: "recovery" | "verification";
  initialEmail?: string;
  linkRequested?: boolean;
}) {
  const verifying = kind === "verification";
  const [contact, setContact] = useState(initialEmail);
  const [validation, setValidation] = useState<string>();
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(linkRequested);
  const [retryAt, setRetryAt] = useState(() => (linkRequested ? Date.now() + 60_000 : 0));
  const field = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);
  function request() {
    if (busy.current || (sent && Date.now() < retryAt)) return;
    const issue = validateLiveCredentials({ email: contact }, "recovery").email;
    setValidation(issue);
    setError("");
    if (issue) {
      setSubmission((previous) => previous + 1);
      return;
    }
    // Screen transition only: no account lookup, token, email delivery or session.
    hapticFeedback("tap");
    setRetryAt(Date.now() + 60_000);
    setSent(true);
  }
  if (sent)
    return (
      <>
        <AuthBackLink href="/sign-in" />
        <div ref={confirmation} tabIndex={-1} className="outline-none">
          <AuthHeading
            title="Check your email"
            description={
              verifying
                ? "Open the verification link in your inbox."
                : "If an account matches, you’ll receive a password reset link."
            }
          />
        </div>
        <AuthField id="recovery-sent-email" label="Email address">
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <Icon name="mail" />
            </InputGroupAddon>
            <IconTooltip
              icon="mail"
              label={contact.trim()}
              render={
                <InputGroupInput
                  id="recovery-sent-email"
                  data-slot="input-group-control"
                  value={contact.trim()}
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
                    onClick={() => {
                      hapticFeedback("selection");
                      setSent(false);
                      setValidation(undefined);
                      setError("");
                      requestAnimationFrame(() => field.current?.focus());
                    }}
                  >
                    <Icon name="edit" aria-hidden="true" />
                  </InputGroupButton>
                }
              />
            </InputGroupAddon>
          </InputGroup>
        </AuthField>
        <AuthActionError message={error} />

        <div className="grid gap-3">
          <AuthInboxButton email={contact} />
          <AuthResendButton retryAt={retryAt} onClick={request} />
        </div>
      </>
    );
  return (
    <>
      <AuthBackLink href="/sign-in" />
      <AuthHeading
        title={verifying ? "Verify your email" : "Forgot your password?"}
        description={verifying ? "Get a verification link by email." : "Get a reset link by email."}
      />
      <AuthActionError message={error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          request();
        }}
      >
        <FormValidationSummary
          errors={{ contact: validation }}
          prefix="recovery"
          submission={submission}
        />
        <AuthField id="recovery-contact" label="Email address" error={validation}>
          <Input
            leftIcon={<Icon name="mail" />}
            ref={field}
            id="recovery-contact"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120}
            required
            placeholder="alex@example.com"
            value={contact}
            aria-invalid={!!validation}
            aria-describedby={fieldDescription("recovery-contact", validation)}
            onChange={(event) => {
              setContact(event.target.value);
              setValidation(undefined);
              setError("");
            }}
          ></Input>
        </AuthField>
        <Button size="md" type="submit">
          {verifying ? "Send verification link" : "Send reset link"}
        </Button>
      </form>
    </>
  );
}
