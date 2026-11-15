"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { ownerDestination } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AuthActionError } from "@/components/auth/auth-field";
import { AuthHeading } from "@/components/auth/auth-shell";

export function OwnerVerification() {
  const { state, ready } = useOwnerSetup();
  const router = useRouter();
  const [error, setError] = useState("");
  if (!ready)
    return (
      <div role="status" aria-label="Loading your account setup">
        <Skeleton></Skeleton>
      </div>
    );
  if (!state)
    return (
      <>
        <AuthHeading
          title="Start with your owner account"
          description="Create your account before setting up your food business. If you already started on another device, sign in to continue."
        />
        <Button nativeButton={false} render={<Link href="/sign-up" />}>
          Create owner account
        </Button>
      </>
    );
  return (
    <>
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-primary">
        <Icon name="mail" aria-hidden="true" className="size-7" />
      </span>
      <AuthHeading
        title="Verify your email"
        description="Your email connects you to your business and helps you recover your account. In the live flow, you’ll open a verification link to continue."
      />
      <p className="mb-6 text-label-large font-semibold wrap-anywhere">{state.owner.email}</p>
      <AuthActionError message={error} />
      {state.emailStep === "preview-confirmed" ? (
        <Button nativeButton={false} render={<Link href={ownerDestination(state)} />}>
          Continue your setup
          <Icon name="arrow_forward" aria-hidden="true" />
        </Button>
      ) : (
        <>
          <NativeM3Alert variant={"info"} role={"status"}>
            <NativeM3AlertTitle>
              {"Email delivery isn’t connected in this UI build"}
            </NativeM3AlertTitle>
            <NativeM3AlertDescription>
              No verification email was sent. Open the sample message below to continue through the
              setup screens.
            </NativeM3AlertDescription>
          </NativeM3Alert>
          <details className="rounded-md border border-border p-5">
            <summary className="min-h-11 cursor-pointer content-center rounded-full text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Open verification message preview
            </summary>
            <div className="mt-4 border-t border-border pt-5">
              <p className="text-title-large font-bold">
                Welcome, {state.owner.name.split(/\s+/)[0]}
              </p>
              <p className="mt-3 text-sm/6 text-muted-foreground">
                Your next step is to add your business details. This sample message demonstrates
                where the verified email link would take you.
              </p>
              <Button
                onClick={() => {
                  try {
                    ownerSetup.dispatch({ type: "emailPreviewConfirmed" }, state.revision);
                    router.push("/onboarding?step=restaurant");
                  } catch (cause) {
                    setError(
                      cause instanceof Error ? cause.message : "Unable to continue. Try again.",
                    );
                  }
                }}
              >
                Continue setup preview
                <Icon name="arrow_forward" aria-hidden="true" />
              </Button>
            </div>
          </details>
        </>
      )}
      <p className="mt-6 text-xs/5 text-muted-foreground">
        This step does not verify an email address or create an authenticated session. Live
        verification must be confirmed by the authentication service.
      </p>
    </>
  );
}
