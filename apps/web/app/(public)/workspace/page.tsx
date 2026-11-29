import type { Metadata } from "next";

import { previewMode } from "@/lib/deployment-mode";

import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { ManualOwnerWorkspace } from "@/components/owner/manual-owner-workspace";
export const metadata: Metadata = {
  title: { absolute: "Your restaurant workspace · Table Service" },
};
export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[]; setup?: string | string[] }>;
}) {
  if (!previewMode) {
    const { section, setup } = await searchParams;
    return (
      <LiveWorkspacePage
        section={typeof section === "string" ? section : "overview"}
        allowIncomplete={setup === "saved"}
      />
    );
  }
  const { setup, section } = await searchParams;
  return (
    <ManualOwnerWorkspace
      section={typeof section === "string" ? section : "overview"}
      allowLegacy={setup !== "manual"}
    />
  );
}
