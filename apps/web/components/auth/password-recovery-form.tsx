"use client";

import { useEffect, useRef, useState } from "react";

import { IconArrowRight, IconMail } from "@tabler/icons-react";
import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Input } from "@workspace/ui/components/m3e/input";

import { staffContactKey } from "@/lib/admin-access";
import { authEntryRoutes, authLinkPath, validateAuthContact } from "@/lib/auth-preview";
import { ownerContactMatches } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useOwnerSetup } from "@/lib/use-owner-setup";
import { useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { authDemoContact } from "@/data/static/auth";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthLinkTools } from "./auth-link-tools";
import { AuthBackLink, AuthHeading } from "./auth-shell";

export function PasswordRecoveryForm({ demoMode = false }: { demoMode?: boolean }) {
  const routes = authEntryRoutes(demoMode);
  const ready = useRestaurantPreviewReady();
  const owner = useOwnerSetup();
  const [contact, setContact] = useState("");
  const [validation, setValidation] = useState<string>();
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [path, setPath] = useState("");
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const field = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);
  useEffect(() => {
    if (!sent) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sent]);
  function request() {
    if (!ready || !owner.ready || busy.current) return;
    const issue = validateAuthContact(contact);
    setValidation(issue);
    setError("");
    if (issue) {
      setSubmission((previous) => previous + 1);
      return;
    }
    busy.current = true;
    try {
      restaurantPreview.refresh();
      const member = restaurantPreview
        .getSnapshot()
        .staff.find((entry) => staffContactKey(entry.contact) === staffContactKey(contact));
      let nextPath = "";
      ownerSetup.refresh();
      const ownerState = ownerSetup.getSnapshot();
      const ownMember = ownerState ? ownerContactMatches(ownerState, contact) : undefined;
      if (
        ownMember?.active &&
        ownMember.accessReady !== false &&
        ownerState?.emailStep === "preview-confirmed"
      ) {
        ownerSetup.dispatch({
          type: "authLinkGenerate",
          id: ownMember.id,
          token: `demo-${crypto.randomUUID()}`,
          kind: "reset",
          expectedRevision: ownMember.revision,
          at: Date.now(),
        });
        nextPath = `${authLinkPath(ownerSetup.getSnapshot()!.authLinks[ownMember.id]!)}&workspace=${ownerState.id}`;
      } else if (demoMode && !ownMember && member?.active && member.accessReady !== false) {
        restaurantPreview.dispatch({
          type: "authLinkGenerate",
          id: member.id,
          token: `demo-${crypto.randomUUID()}`,
          kind: "reset",
          expectedRevision: member.revision,
          at: Date.now(),
        });
        nextPath = authLinkPath(restaurantPreview.getSnapshot().authLinks[member.id]!);
      }
      setPath(nextPath);
      setRetryAt(Date.now() + 60_000);
      setNow(Date.now());
      setSent(true);
    } catch {
      setError(
        "We couldn’t prepare the reset request. Your details are preserved. Please try again.",
      );
    } finally {
      busy.current = false;
    }
  }
  if (sent)
    return (
      <>
        <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-primary">
          <IconMail aria-hidden="true" className="size-7" stroke={1.6} />
        </span>
        <div ref={confirmation} tabIndex={-1} className="outline-none">
          <AuthHeading
            title="Check your messages"
            description="If an active account matches those details, you’ll receive a password reset link. Check your email, spam folder or messages."
          />
        </div>
        <AuthActionError message={error} />
        <NativeM3Alert variant={"default"} role={"status"}>
          <NativeM3AlertTitle>{"Design preview"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            No email or SMS was sent.{" "}
            {owner.state
              ? "A matching account in your saved setup can open its sample reset link below."
              : demoMode
                ? `Use ${authDemoContact} to explore a sample reset link.`
                : "Saved accounts can explore a sample reset link here."}{" "}
            Reset links expire after 30 minutes.
          </NativeM3AlertDescription>
        </NativeM3Alert>
        {path && (
          <div className="mb-6 border-y border-border py-5">
            <AuthLinkTools key={path} path={path} label="Sample reset message" />
          </div>
        )}
        <div className="grid gap-3">
          <Button disabled={now < retryAt} onClick={request} variant={"outline"}>
            Request another link
          </Button>
          <Button
            onClick={() => {
              setSent(false);
              setPath("");
              setValidation(undefined);
              setError("");
            }}
            variant={"ghost"}
          >
            Use different details
          </Button>
        </div>
        {now < retryAt && (
          <p role="status" className="mt-3 text-body-small text-muted-foreground">
            You can request another link after one minute.
          </p>
        )}
        <div className="mt-4">
          <AuthBackLink href={routes.signIn} />
        </div>
      </>
    );
  return (
    <>
      <AuthBackLink href={routes.signIn} />
      <AuthHeading
        title="Forgot your password?"
        description="Enter the email or phone number on your restaurant account. We’ll help you get back to your workspace."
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
        <AuthField
          id="recovery-contact"
          label="Email or phone"
          error={validation}
          hint="Use the same details your restaurant admin added to your account."
        >
          <Input
            ref={field}
            id="recovery-contact"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120}
            required
            placeholder="you@restaurant.com"
            value={contact}
            aria-invalid={!!validation}
            aria-describedby={fieldDescription("recovery-contact", validation, true)}
            onChange={(event) => {
              setContact(event.target.value);
              setValidation(undefined);
              setError("");
            }}
          ></Input>
        </AuthField>
        <Button type="submit" disabled={!ready}>
          Send reset link
          <IconArrowRight aria-hidden="true" />
        </Button>
      </form>
      <p className="mt-6 text-xs/5 text-muted-foreground">
        Can’t access your email or phone? Ask your restaurant admin to review your account and
        generate a new access link.
      </p>
      <p className="mt-5 text-xs/5 text-muted-foreground">
        UI preview · No messages are sent.{" "}
        {demoMode
          ? `Try ${authDemoContact} to follow the sample reset flow.`
          : "Use an account from your saved restaurant setup to follow the reset screens."}
      </p>
    </>
  );
}
