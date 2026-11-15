"use client";

import { useRef, useState, useTransition } from "react";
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
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";

import { authEntryRoutes, previewSignIn, validateSignIn } from "@/lib/auth-preview";
import { ownerContactMatches, ownerDestination } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { serviceWorkspaceDestination } from "@/lib/service-workspace";
import { useOwnerSetup } from "@/lib/use-owner-setup";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { adminStaffRoles } from "@/data/static/admin-staff";
import { authDemoPassword } from "@/data/static/auth";

import { AuthActionError, AuthField, fieldDescription } from "./auth-field";
import { AuthHeading } from "./auth-shell";

export function SignInForm({ scenario = "" }: { scenario?: string }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const owner = useOwnerSetup();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const connectionErrorShown = useRef(false);
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [caps, setCaps] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validateSignIn>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  const limited = scenario === "rate-limited";
  const demoMode = ["demo", "connection-error", "rate-limited"].includes(scenario);
  return (
    <>
      <AuthHeading
        title="Welcome back"
        description="Sign in to your restaurant workspace. Your account takes you to the right place."
      />
      {limited && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"Too many sign-in attempts"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Please wait a few minutes before trying again. You can also reset your password.
            <Link
              href="/sign-in?preview=demo"
              className="mt-2 flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              Restart sign-in preview
            </Link>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <AuthActionError message={error} />
      <form
        ref={form}
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready || !owner.ready || pending || limited) return;
          const next = validateSignIn(contact, password);
          setErrors(next);
          setError("");
          if (Object.keys(next).length) {
            setSubmission((previous) => previous + 1);
            return;
          }
          if (scenario === "connection-error" && !connectionErrorShown.current) {
            connectionErrorShown.current = true;
            setError(
              "We couldn’t connect. Your details are still here. Check your connection, then select Sign in to workspace to retry.",
            );
            return;
          }
          try {
            const ownMember = owner.state ? ownerContactMatches(owner.state, contact) : undefined;
            if (ownMember && owner.state) {
              const member = previewSignIn(owner.state.staff, contact, password);
              ownerSetup.dispatch({ type: "previewActor", id: member.id });
              startTransition(() =>
                router.push(
                  member.role === "owner"
                    ? ownerDestination(ownerSetup.getSnapshot())
                    : "/workspace",
                ),
              );
            } else if (demoMode) {
              const member = previewSignIn(state.staff, contact, password);
              startTransition(() => router.push(serviceWorkspaceDestination(member)));
            } else
              throw new Error(
                "We couldn’t sign you in with those details. Check your email or phone and password, or create an owner account to get started.",
              );
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "Unable to sign in. Please try again.",
            );
          }
        }}
      >
        <FormValidationSummary errors={errors} prefix="sign-in" submission={submission} />
        <AuthField id="sign-in-contact" label="Email or phone" error={errors.contact}>
          <Input
            id="sign-in-contact"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={120}
            placeholder="you@restaurant.com"
            value={contact}
            aria-invalid={!!errors.contact}
            aria-describedby={fieldDescription("sign-in-contact", errors.contact)}
            onChange={(event) => {
              setContact(event.target.value);
              setError("");
              if (errors.contact) setErrors((previous) => ({ ...previous, contact: undefined }));
            }}
          ></Input>
        </AuthField>
        <AuthField id="sign-in-password" label="Password" error={errors.password}>
          <PasswordInput
            id="sign-in-password"
            name="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={fieldDescription("sign-in-password", errors.password)}
            onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
            onBlur={() => setCaps(false)}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
              if (errors.password) setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          ></PasswordInput>
        </AuthField>
        {caps && (
          <p role="status" className="text-body-small text-on-tertiary-container">
            Caps Lock is on.
          </p>
        )}
        <div className="-mt-2 flex justify-end">
          <Link
            href={authEntryRoutes(demoMode).recovery}
            className="inline-flex min-h-11 items-center rounded-full px-2 text-label-large font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Forgot password?
          </Link>
        </div>
        <Button
          type="submit"
          disabled={!ready || !owner.ready || limited || pending}
          aria-busy={pending}
        >
          {pending ? (
            "Opening workspace"
          ) : (
            <>
              Sign in to workspace
              <Icon name="arrow_forward" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>
      {owner.state && scenario !== "demo" && (
        <NativeM3Alert variant={"default"} role={"status"}>
          <NativeM3AlertTitle>{"Your setup is saved in this browser"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            <p className="wrap-anywhere">
              {owner.state.owner.email} · This UI preview doesn’t save passwords. Use{" "}
              {authDemoPassword} for sample sign-in, or resume your owner setup.
            </p>
            <Button
              onClick={() => {
                try {
                  ownerSetup.dispatch({ type: "previewActor", id: owner.state!.id });
                  startTransition(() => router.push(ownerDestination(ownerSetup.getSnapshot())));
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : "Unable to resume setup. Try again.",
                  );
                }
              }}
              variant={"outline"}
            >
              Resume owner setup preview
            </Button>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <p className="mt-6 text-body-medium text-muted-foreground">
        Opening a new restaurant?{" "}
        <Link
          href="/sign-up"
          className="inline-flex min-h-11 items-center rounded-full px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create owner account
        </Link>
      </p>
      <p className="mt-6 flex items-start gap-2 text-xs/5 text-muted-foreground">
        <Icon name="lock" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        New to the team? Open the setup link from your restaurant admin. Guests don’t need an
        account.
      </p>
      {demoMode && (
        <details className="mt-8 border-t border-border pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-full px-2 text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Choose a demo account
            <Icon name="expand_more" aria-hidden="true" className="size-4" />
          </summary>
          <p className="mt-3 text-xs/5 text-muted-foreground">
            Preview only. Choose a person to fill the public demo details. Password:{" "}
            <span className="font-semibold text-foreground">{authDemoPassword}</span>. Don’t enter a
            real password.
          </p>
          <ul className="mt-3 divide-y divide-border">
            {state.staff.map((member) => (
              <li key={member.id}>
                <NativeM3Item
                  render={
                    <button
                      type="button"
                      disabled={!ready || pending}
                      onClick={() => {
                        setContact(member.contact);
                        setPassword(authDemoPassword);
                        setErrors({});
                        setError("");
                        form.current?.querySelector<HTMLElement>("#sign-in-contact")?.focus();
                      }}
                    />
                  }
                >
                  <span className="min-w-0">
                    <span className="block text-label-large font-semibold wrap-anywhere">
                      {member.name}
                    </span>
                    <span className="mt-1 block text-body-small wrap-anywhere text-muted-foreground">
                      {member.contact}
                    </span>
                  </span>
                  <span className="shrink-0 text-body-small text-muted-foreground">
                    {!member.active
                      ? "Inactive"
                      : member.accessReady === false
                        ? "Setup needed"
                        : adminStaffRoles.find((role) => role.value === member.role)?.label}
                  </span>
                </NativeM3Item>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
