import { redirect } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { getLiveWorkspace } from "@/lib/live/workspace";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveAuthUnavailable } from "@/components/auth/live-auth-forms";

import { LiveWorkspaceLoadError, LiveWorkspaceScreen } from "./live-workspace-screen";

export async function LiveWorkspacePage({
  section = "overview",
  allowIncomplete = false,
}: {
  section?: string;
  allowIncomplete?: boolean;
}) {
  const config = authConfigurationStatus();
  if (!config.configured)
    return (
      <AuthShell>
        <LiveAuthUnavailable />
      </AuthShell>
    );
  await requireVerifiedUser();
  let workspace;
  try {
    workspace = await getLiveWorkspace();
  } catch {
    return <LiveWorkspaceLoadError />;
  }
  if (!workspace) redirect("/onboarding");
  if (
    workspace.member.role === "owner" &&
    !workspace.restaurant.setupCompletedAt &&
    !allowIncomplete
  )
    redirect(`/onboarding?step=${workspace.restaurant.onboardingStep}`);
  if (workspace.member.role === "owner" && ["restaurant", "menu", "tables"].includes(section))
    redirect(`/onboarding?step=${section}`);
  const allowed = ["overview", "restaurant", "menu", "tables", "team"];
  if (
    !allowed.includes(section) ||
    (workspace && workspace.member.role !== "owner" && section !== "overview")
  )
    redirect("/workspace");
  return <LiveWorkspaceScreen workspace={workspace} section={section} />;
}
