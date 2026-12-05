import type { ReactNode } from "react";

import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";

import { AdminShell } from "@/components/admin/admin-shell";
import { LiveWorkspacePage } from "@/components/live/live-workspace-page";
import { NestWorkspacePage } from "@/components/live/nest-workspace-page";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";
import { LocalStaffBoundary } from "@/components/service/local-staff-boundary";

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (nestAuthMode) return <NestWorkspacePage mode="dashboard" />;
  if (!previewMode) return <LiveWorkspacePage />;
  const Boundary = localDemoMode ? LocalStaffBoundary : DedicatedWorkspaceBoundary;
  return (
    <Boundary responsibility="manage">
      <AdminShell>{children}</AdminShell>
    </Boundary>
  );
}
