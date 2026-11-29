"use client";

import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { applyOwnerBusinessCommand, ownerBusinessSnapshot } from "@/lib/business-setup-preview";
import { ownerDestination } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { PageContainer } from "@/components/layout/page-container";

import { BusinessSetupWizard } from "./business-setup-wizard";
import { OwnerSetupFrame } from "./owner-setup-frame";

export function OwnerOnboardingFlow({ requestedStep }: { requestedStep: string }) {
  const { state, ready, storageIssue } = useOwnerSetup();
  if (!ready)
    return (
      <PageContainer
        as="main"
        className="grid gap-6 py-5"
        role="status"
        aria-label="Loading business setup"
      >
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </PageContainer>
    );
  if (!state || state.previewActorId !== state.id || state.emailStep !== "preview-confirmed")
    return (
      <OwnerSetupFrame>
        <div className="max-w-xl space-y-5">
          <h1 className="text-headline-large font-bold">Let’s start with your account</h1>
          <NativeM3Alert variant={"default"} role={"status"}>
            <NativeM3AlertDescription>
              Sign in to your owner account and complete the email verification step to continue
              setting up your business.
            </NativeM3AlertDescription>
          </NativeM3Alert>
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
