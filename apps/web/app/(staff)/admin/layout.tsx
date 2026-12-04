import type { ReactNode } from "react";

import { localDemoMode, previewMode } from "@/lib/deployment-mode";

import { AdminShell } from "@/components/admin/admin-shell";
import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";
import { LocalStaffBoundary } from "@/components/service/local-staff-boundary";

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!previewMode) return <LiveWorkspacePage />;
  const Boundary = localDemoMode ? LocalStaffBoundary : DedicatedWorkspaceBoundary;
  return (
    <Boundary responsibility="manage">
      <AdminShell>{children}</AdminShell>
    </Boundary>
  );
}
