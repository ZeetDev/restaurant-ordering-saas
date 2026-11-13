import { redirect } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { getLiveWorkspace } from "@/lib/live/workspace";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveAuthUnavailable } from "@/components/auth/live-auth-forms";

import { LiveWorkspaceLoadError, LiveWorkspaceScreen } from "./live-workspace-screen";

export async function LiveWorkspacePage({ section = "overview" }: { section?: string }) {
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
  const allowed = ["overview", "restaurant", "menu", "tables", "team", "preferences"];
  if (
    !allowed.includes(section) ||
    (workspace &&
      workspace.member.role !== "owner" &&
      !["overview", "preferences"].includes(section))
  )
    redirect("/workspace");
  return (
    <LiveWorkspaceScreen
      workspace={workspace}
      menuRequestId={crypto.randomUUID()}
      section={section}
    />
  );
}
