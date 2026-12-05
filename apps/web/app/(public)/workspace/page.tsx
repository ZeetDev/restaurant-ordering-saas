import { redirect } from "next/navigation";

import { nestAuthMode } from "@/lib/deployment-mode";

import { NestWorkspacePage } from "@/components/live/nest-workspace-page";

export default function LegacyWorkspacePage() {
  if (nestAuthMode) return <NestWorkspacePage mode="entry" />;
  redirect("/admin");
}
