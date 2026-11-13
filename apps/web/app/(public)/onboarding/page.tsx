import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { OwnerOnboardingFlow } from "@/components/owner/owner-onboarding-flow";

export const metadata: Metadata = { title: { absolute: "Set up your restaurant · Table Service" } };
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { step } = await searchParams;
  if (!previewMode)
    return (
      <LiveWorkspacePage
        section={
          typeof step === "string" &&
          ["restaurant", "menu", "tables", "team", "preferences"].includes(step)
            ? step
            : "restaurant"
        }
      />
    );
  return <OwnerOnboardingFlow requestedStep={typeof step === "string" ? step : ""} />;
}
