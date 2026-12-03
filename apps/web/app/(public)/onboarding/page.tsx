import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveBusinessOnboardingPage } from "@/components/live/live-business-onboarding-page";
import { BusinessDetailsOnboarding } from "@/components/owner/business-details-onboarding";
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
  if (!previewMode)
    return <LiveBusinessOnboardingPage requestedStep={typeof step === "string" ? step : ""} />;
  if (
    typeof step === "string" &&
    (step === "setup" ||
      step === "test" ||
      step === "review" ||
      manualSetupSteps.some((task) => task.id === step))
  )
    return (
      <ManualSetupOnboarding
        requestedStep={step}
        requestedTable={typeof table === "string" ? table : undefined}
      />
    );
  return <BusinessDetailsOnboarding initialStep={step === "contact" ? "contact" : "restaurant"} />;
}
