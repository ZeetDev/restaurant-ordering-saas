import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { localDemoMode, previewMode } from "@/lib/deployment-mode";
import { requireLocalDemoIdentity } from "@/lib/local-demo-session";

import { LiveBusinessOnboardingPage } from "@/components/live/live-business-onboarding-page";
import { BusinessDetailsOnboarding } from "@/components/owner/business-details-onboarding";
import { LocalOnboardingBoundary } from "@/components/owner/local-onboarding-boundary";
import { ManualSetupOnboarding } from "@/components/owner/manual-setup-onboarding";

import { manualSetupSteps } from "@/data/static/manual-setup";

export const metadata: Metadata = {
  title: { absolute: "Set up your food business · Table Service" },
};
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[]; table?: string | string[] }>;
}) {
  const { step, table } = await searchParams;
  if (localDemoMode && (await requireLocalDemoIdentity("/onboarding")).role !== "owner")
    redirect("/admin");
  if (!previewMode)
    return <LiveBusinessOnboardingPage requestedStep={typeof step === "string" ? step : ""} />;
  const manual =
    typeof step === "string" &&
    (step === "setup" ||
      step === "test" ||
      step === "review" ||
      manualSetupSteps.some((task) => task.id === step));
  const content = manual ? (
    <ManualSetupOnboarding
      requestedStep={step}
      requestedTable={typeof table === "string" ? table : undefined}
    />
  ) : (
    <BusinessDetailsOnboarding
      initialStep={step === "contact" || step === "branding" ? step : "restaurant"}
    />
  );
  return localDemoMode ? <LocalOnboardingBoundary>{content}</LocalOnboardingBoundary> : content;
}
