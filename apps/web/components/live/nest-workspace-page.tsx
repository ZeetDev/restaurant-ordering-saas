import { redirect } from "next/navigation";

import { Typography } from "@workspace/ui/components/m3e/typography";

import { NestAuthError } from "@/lib/auth/nest-transport";
import {
  getNestBusinessContext,
  getNestSetupSnapshot,
  nestDashboardModel,
  nestPostSignInPath,
} from "@/lib/live/nest-workspace";

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";

import { LiveBusinessOnboarding } from "./live-business-onboarding";
import { LiveSignOut, LiveWorkspaceLoadError, LiveWorkspaceScreen } from "./live-workspace-screen";

export async function NestWorkspacePage({
  mode,
  requestedStep = "",
}: {
  mode: "entry" | "onboarding" | "dashboard";
  requestedStep?: string;
}) {
  let context;
  try {
    context = await getNestBusinessContext();
  } catch (error) {
    if (error instanceof NestAuthError && error.status === 401) redirect("/auth/account");
    return <LiveWorkspaceLoadError />;
  }
  if (!context) redirect("/sign-in");
  const { business, setup, user } = context;
  if (mode === "entry") redirect(nestPostSignInPath(context));

  if (mode === "onboarding" && business && !setup) redirect("/admin");
  if (mode === "dashboard" && !setup) {
    if (!business) return <LiveWorkspaceScreen workspace={null} />;
    return (
      <AuthShell>
        <AuthHeading title={business.name} />
        <Typography variant="B2">Restaurant setup is unavailable for this membership.</Typography>
        <LiveSignOut />
      </AuthShell>
    );
  }
  let snapshot;
  try {
    snapshot = await getNestSetupSnapshot(context);
  } catch {
    return <LiveWorkspaceLoadError />;
  }
  if (mode === "onboarding")
    return <LiveBusinessOnboarding initial={snapshot} requestedStep={requestedStep} api />;
  if (!setup) return <LiveWorkspaceScreen workspace={null} />;
  return <LiveWorkspaceScreen workspace={nestDashboardModel(snapshot, user, setup)} api />;
}
