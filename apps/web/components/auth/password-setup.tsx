"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons check circle
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import {
  authEntryRoutes,
  type AuthLinkIssue,
  inspectAuthLink,
  type PreviewAuthLink,
  validatePasswordSetup,
} from "@/lib/auth-preview";
import { ownerSetup } from "@/lib/owner-setup-store";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useOwnerSetup } from "@/lib/use-owner-setup";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { adminStaffRoles } from "@/data/static/admin-staff";
import { authDemoPassword } from "@/data/static/auth";
import { previewRestaurant } from "@/data/static/restaurant-preview";

import { AuthLinkFeedback } from "./auth-feedback";
import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthBackLink, AuthHeading } from "./auth-shell";

const feedbackScenarios: AuthLinkIssue[] = [
  "missing",
  "invalid",
  "expired",
  "revoked",
  "used",
  "inactive",
  "changed",
];

export function PasswordSetup({
  token,
  kind,
  scenario = "",
  workspace = "",
}: {
  token: string;
  kind: PreviewAuthLink["kind"];
  scenario?: string;
  workspace?: string;
}) {
  const demoState = useRestaurantPreview();
  const demoReady = useRestaurantPreviewReady();
  const owner = useOwnerSetup();
  const ownerState = workspace && owner.state?.id === workspace ? owner.state : null;
  const state = workspace ? (ownerState ?? { staff: [], authLinks: {} }) : demoState;
  const ready = workspace ? owner.ready : demoReady;
  const routes = authEntryRoutes(!workspace);
  const [now, setNow] = useState(Date.now);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof validatePasswordSetup>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const busy = useRef(false);
  const successHeading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (complete) successHeading.current?.focus();
  }, [complete]);
  if (!ready)
    return (
      <div role="status" aria-label="Checking your link" className="grid gap-5">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <span className="sr-only">Checking your link…</span>
      </div>
    );
  const { member, link, issue } = inspectAuthLink(state, token, kind, now);
  const previewIssue = feedbackScenarios.includes(scenario as AuthLinkIssue)
    ? (scenario as AuthLinkIssue)
    : undefined;
  if (complete)
    return (
      <>
        <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
          <Icon name="check" aria-hidden="true" className="size-7" />
        </span>
        <div ref={successHeading} tabIndex={-1} className="outline-none">
          <AuthHeading
            title={
              kind === "invite"
                ? "You’re ready for your workspace"
                : "Password reset preview complete"
            }
            description={
              kind === "invite"
                ? `${member?.name ?? "Your account"}, your setup preview is complete. Sign in to open your assigned workspace.`
                : "Your new password passed validation. You can return to sign-in now."
            }
          />
        </div>
        <NativeM3Alert variant={"default"} role={"status"}>
          <NativeM3AlertTitle>{"Password validation complete"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            This preview doesn’t save passwords or change real credentials. Use{" "}
            <span className="font-semibold">{authDemoPassword}</span> at demo sign-in.
          </NativeM3AlertDescription>
        </NativeM3Alert>
        <Button nativeButton={false} render={<Link href={routes.signIn} />}>
          Continue to sign in
          <Icon name="arrow_forward" aria-hidden="true" />
        </Button>
      </>
    );
  if (previewIssue || issue || !member || !link)
    return (
      <AuthLinkFeedback issue={previewIssue ?? issue ?? "invalid"} kind={kind} demo={!workspace} />
    );
  const role = adminStaffRoles.find((entry) => entry.value === member.role)!;
  return (
    <>
      <AuthBackLink href={routes.signIn} />
      <AuthHeading
        title={
          kind === "invite"
            ? `You’re invited, ${member.name.split(/\s+/)[0]}`
            : "Choose a new password"
        }
        description={
          kind === "invite"
            ? "Review your team access and create a password to finish setting up your account."
            : "Set a new password for your restaurant account. You’ll sign in again after this step."
        }
      />
      <div className="mb-6 border-y border-border py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-title-large font-bold wrap-anywhere">
            {ownerState?.profile.name ?? previewRestaurant.name}
          </p>
          <Badge variant={"secondary"}>{role.label}</Badge>
        </div>
        <p className="mt-2 text-body-medium text-muted-foreground">
          {ownerState?.profile.outlet ?? "Main Outlet"} · {role.dashboard} workspace
        </p>
        <p className="mt-3 flex items-start gap-2 text-body-medium wrap-anywhere">
          <Icon
            name="mail"
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          {member.contact}
        </p>
        {kind === "invite" && (
          <p className="mt-3 text-xs/5 text-muted-foreground">
            {role.description}. Your restaurant admin manages this role.
          </p>
        )}
      </div>
      <AuthActionError message={error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy.current) return;
          const next = validatePasswordSetup(password, confirmation);
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            setSubmission((previous) => previous + 1);
            return;
          }
          busy.current = true;
          try {
            if (workspace)
              ownerSetup.dispatch({ type: "authLinkComplete", token, kind, at: Date.now() });
            else
              restaurantPreview.dispatch({ type: "authLinkComplete", token, kind, at: Date.now() });
            setPassword("");
            setConfirmation("");
            setComplete(true);
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : "Unable to complete setup. Your form is preserved.",
            );
          } finally {
            busy.current = false;
          }
        }}
      >
        <FormValidationSummary errors={errors} prefix="setup" submission={submission} />
        <AuthField
          id="setup-password"
          label="New password"
          error={errors.password}
          hint="Use a sample password here. Real passwords are not saved."
        >
          <PasswordInput
            id="setup-password"
            name="new-password"
            visibilityLabel="new password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("setup-password", errors.password, true)}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        <ul
          className="-mt-2 grid gap-2 text-body-small text-muted-foreground"
          aria-label="Password requirements"
        >
          {[
            ["12–128 characters", password.length >= 12 && password.length <= 128],
            ["At least one letter and one number", /[a-z]/i.test(password) && /\d/.test(password)],
          ].map(([label, met]) => {
            const iconName = met ? "check" : "circle";
            return (
              <li
                key={String(label)}
                className={`flex items-center gap-2 ${met ? "text-on-secondary-container" : ""}`}
              >
                <Icon name={iconName} aria-hidden="true" className="size-4 shrink-0" />
                <span className="sr-only">{met ? "Met: " : "Needed: "}</span>
                {label}
              </li>
            );
          })}
        </ul>
        <AuthField id="setup-confirmation" label="Confirm new password" error={errors.confirmation}>
          <PasswordInput
            id="setup-confirmation"
            name="password-confirmation"
            visibilityLabel="password confirmation"
            autoComplete="new-password"
            required
            maxLength={128}
            value={confirmation}
            aria-invalid={!!errors.confirmation}
            aria-describedby={fieldDescription("setup-confirmation", errors.confirmation)}
            onChange={(event) => {
              setConfirmation(event.target.value);
              if (errors.confirmation)
                setErrors((previous) => ({ ...previous, confirmation: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        <Button type="submit">
          {kind === "invite" ? "Finish account setup" : "Reset password"}
          <Icon name="arrow_forward" aria-hidden="true" />
        </Button>
      </form>
      <p className="mt-6 text-xs/5 text-muted-foreground">
        {kind === "invite" ? "Setup" : "Reset"} link expires{" "}
        {new Date(link.expiresAt).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}
        . It can be used once.
      </p>
    </>
  );
}
