import { redirect } from "next/navigation";

import { localDemoMode, previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { FloorStaffShell } from "@/components/floor-staff/floor-staff-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";
import { LocalStaffBoundary } from "@/components/service/local-staff-boundary";

export default async function FloorStaffLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/admin");
  }
  const Boundary = localDemoMode ? LocalStaffBoundary : DedicatedWorkspaceBoundary;
  return (
    <Boundary responsibility="floor">
      <FloorStaffShell>{children}</FloorStaffShell>
    </Boundary>
  );
}
