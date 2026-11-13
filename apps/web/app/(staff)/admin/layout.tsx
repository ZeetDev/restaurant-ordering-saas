import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DedicatedWorkspaceBoundary responsibility="manage">
      <AdminShell>{children}</AdminShell>
    </DedicatedWorkspaceBoundary>
  );
}
