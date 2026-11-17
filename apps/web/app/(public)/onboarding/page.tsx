import type { Metadata } from "next";

import { OwnerOnboardingFlow } from "@/components/owner/owner-onboarding-flow";

export const metadata: Metadata = { title: { absolute: "Set up your restaurant · Table Service" } };
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { step } = await searchParams;
  return <OwnerOnboardingFlow requestedStep={typeof step === "string" ? step : ""} />;
}
