"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { IconArrowRight, IconChevronDown, IconLock } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { PasswordInput } from "@workspace/ui/components/password-input";

import { authEntryRoutes, previewSignIn, validateSignIn } from "@/lib/auth-preview";
import { ownerContactMatches, ownerDestination } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { serviceWorkspaceDestination, serviceWorkspaceScope } from "@/lib/service-workspace";
import { connectServiceWorkspace } from "@/lib/service-workspace-store";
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
        <Notice tone="warning" title="Too many sign-in attempts" className="mb-5">
          Please wait a few minutes before trying again. You can also reset your password.
          <Link
            href="/sign-in?preview=demo"
            className="mt-2 flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Restart sign-in preview
          </Link>
        </Notice>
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
              const preference = connectServiceWorkspace(
                serviceWorkspaceScope({
                  environment: "preview",
                  restaurantId: "spice-garden",
                  userId: member.id,
                  role: member.role,
                  outletId: member.outlet,
                }),
                "dedicated",
              ).getSnapshot();
              startTransition(() =>
                router.push(serviceWorkspaceDestination(member, preference.view)),
              );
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
          />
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
          />
        </AuthField>
        {caps && (
          <p role="status" className="text-caption text-restaurant-warning-ink">
            Caps Lock is on.
          </p>
        )}
        <div className="-mt-2 flex justify-end">
          <Link
            href={authEntryRoutes(demoMode).recovery}
            className="inline-flex min-h-11 items-center rounded-control px-2 text-label font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Forgot password?
          </Link>
        </div>
        <Button
          type="submit"
          size="xl"
          className="w-full"
          disabled={!ready || !owner.ready || limited}
          isLoading={pending}
          loadingText="Opening workspace"
        >
          Sign in to workspace
          <IconArrowRight aria-hidden="true" />
        </Button>
      </form>
      {owner.state && scenario !== "demo" && (
        <Notice className="mt-6" title="Your setup is saved in this browser">
          <p className="wrap-anywhere">
            {owner.state.owner.email} · This UI preview doesn’t save passwords. Use{" "}
            {authDemoPassword} for sample sign-in, or resume your owner setup.
          </p>
          <Button
            className="mt-3"
            variant="outline"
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
          >
            Resume owner setup preview
          </Button>
        </Notice>
      )}
      <p className="mt-6 text-body text-muted-foreground">
        Opening a new restaurant?{" "}
        <Link
          href="/sign-up"
          className="inline-flex min-h-11 items-center rounded-control px-2 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create owner account
        </Link>
      </p>
      <p className="mt-6 flex items-start gap-2 text-xs/5 text-muted-foreground">
        <IconLock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        New to the team? Open the setup link from your restaurant admin. Guests don’t need an
        account.
      </p>
      {demoMode && (
        <details className="mt-8 border-t border-border pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-2 text-label font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Choose a demo account
            <IconChevronDown aria-hidden="true" className="size-4" />
          </summary>
          <p className="mt-3 text-xs/5 text-muted-foreground">
            Preview only. Choose a person to fill the public demo details. Password:{" "}
            <span className="font-semibold text-foreground">{authDemoPassword}</span>. Don’t enter a
            real password.
          </p>
          <ul className="mt-3 divide-y divide-border">
            {state.staff.map((member) => (
              <li key={member.id}>
                <button
                  type="button"
                  disabled={!ready || pending}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-inset px-2 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  onClick={() => {
                    setContact(member.contact);
                    setPassword(authDemoPassword);
                    setErrors({});
                    setError("");
                    form.current?.querySelector<HTMLElement>("#sign-in-contact")?.focus();
                  }}
                >
                  <span className="min-w-0">
                    <span className="block text-label font-semibold wrap-anywhere">
                      {member.name}
                    </span>
                    <span className="mt-1 block text-caption wrap-anywhere text-muted-foreground">
                      {member.contact}
                    </span>
                  </span>
                  <span className="shrink-0 text-caption text-muted-foreground">
                    {!member.active
                      ? "Inactive"
                      : member.accessReady === false
                        ? "Setup needed"
                        : adminStaffRoles.find((role) => role.value === member.role)?.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
