import type { ReactNode } from "react";

import { previewMode } from "@/lib/deployment-mode";

import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { AdminShell } from "@/components/admin/admin-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!previewMode) return <LiveWorkspacePage />;
  return (
    <DedicatedWorkspaceBoundary responsibility="manage">
      <AdminShell>{children}</AdminShell>
    </DedicatedWorkspaceBoundary>
  );
}
