"use client";

import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";

import { applyOwnerBusinessCommand, ownerBusinessSnapshot } from "@/lib/business-setup-preview";
import { ownerDestination } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { BusinessSetupWizard } from "./business-setup-wizard";
import { OwnerSetupFrame } from "./owner-setup-frame";

export function OwnerOnboardingFlow({ requestedStep }: { requestedStep: string }) {
  const { state, ready, storageIssue } = useOwnerSetup();
  if (!ready)
    return (
      <main
        className="mx-auto grid max-w-5xl gap-6 p-5"
        role="status"
        aria-label="Loading business setup"
      >
        <Skeleton className="h-20" />
        <Skeleton className="h-96" />
      </main>
    );
  if (!state || state.previewActorId !== state.id || state.emailStep !== "preview-confirmed")
    return (
      <OwnerSetupFrame>
        <div className="max-w-xl space-y-5">
          <h1 className="text-display font-bold">Let’s start with your account</h1>
          <Notice>
            Sign in to your owner account and complete the email verification step to continue
            setting up your business.
          </Notice>
          <Button
            nativeButton={false}
            render={
              <Link
                href={
                  state && state.previewActorId === state.id ? ownerDestination(state) : "/sign-in"
                }
              />
            }
          >
            Continue account setup
          </Button>
        </div>
      </OwnerSetupFrame>
    );
  return (
    <BusinessSetupWizard
      key={state.id}
      initial={ownerBusinessSnapshot(state)}
      requestedStep={requestedStep}
      preview
      storageIssue={storageIssue}
      run={async (command, version) => applyOwnerBusinessCommand(ownerSetup, command, version)}
      reload={async () => {
        ownerSetup.refresh();
        const next = ownerSetup.getSnapshot();
        if (!next) throw new Error("Sign in again to continue.");
        return ownerBusinessSnapshot(next);
      }}
    />
  );
}
