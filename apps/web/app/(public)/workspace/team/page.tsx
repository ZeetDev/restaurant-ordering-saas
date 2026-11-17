import type { Metadata } from "next";

import { OwnerWorkspace } from "@/components/owner/owner-workspace";
export const metadata: Metadata = { title: { absolute: "Your team & access · Table Service" } };
export default function WorkspaceTeamPage() {
  return <OwnerWorkspace section="team" />;
}
