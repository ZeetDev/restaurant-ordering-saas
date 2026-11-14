import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveBusinessOnboardingPage } from "@/components/live/live-business-onboarding-page";
import { OwnerOnboardingFlow } from "@/components/owner/owner-onboarding-flow";

export const metadata: Metadata = {
  title: { absolute: "Set up your food business · Table Service" },
};
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { step } = await searchParams;
  if (!previewMode)
    return <LiveBusinessOnboardingPage requestedStep={typeof step === "string" ? step : ""} />;
  return <OwnerOnboardingFlow requestedStep={typeof step === "string" ? step : ""} />;
}
