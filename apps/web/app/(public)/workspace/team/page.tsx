import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { OwnerWorkspace } from "@/components/owner/owner-workspace";
export const metadata: Metadata = { title: { absolute: "Your team & access · Table Service" } };
export default function WorkspaceTeamPage() {
  if (!previewMode) return <LiveWorkspacePage section="team" />;
  return <OwnerWorkspace section="team" />;
}
