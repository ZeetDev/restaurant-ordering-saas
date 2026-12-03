import { redirect } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { getLiveWorkspace } from "@/lib/live/workspace";
import { createSupabaseServerClient, requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveAuthUnavailable } from "@/components/auth/live-auth-forms";

import { LiveWorkspaceLoadError, LiveWorkspaceScreen } from "./live-workspace-screen";

export async function LiveWorkspacePage() {
  const config = authConfigurationStatus();
  if (!config.configured)
    return (
      <AuthShell>
        <LiveAuthUnavailable />
      </AuthShell>
    );
  const user = await requireVerifiedUser();
  if (!user.email_confirmed_at) redirect("/verify-email");
  let workspace;
  try {
    workspace = await getLiveWorkspace();
    if (!workspace) {
      const client = await createSupabaseServerClient();
      const result = await client.rpc("bootstrap_restaurant_workspace");
      if (!result.error) workspace = await getLiveWorkspace();
    }
  } catch {
    return <LiveWorkspaceLoadError />;
  }
  if (!workspace) return <LiveWorkspaceLoadError />;
  return <LiveWorkspaceScreen workspace={workspace} />;
}
