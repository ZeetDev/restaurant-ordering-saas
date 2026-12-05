import { redirect } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";

export default function LegacyWorkspaceTeamPage() {
  redirect(previewMode ? "/admin/staff" : "/admin#team");
}
