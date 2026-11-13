import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { OwnerWorkspace } from "@/components/owner/owner-workspace";
export const metadata: Metadata = {
  title: { absolute: "Your restaurant workspace · Table Service" },
};
export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  if (!previewMode) {
    const { section } = await searchParams;
    return <LiveWorkspacePage section={typeof section === "string" ? section : "overview"} />;
  }
  return <OwnerWorkspace />;
}
