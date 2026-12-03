import { redirect } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { FloorStaffShell } from "@/components/floor-staff/floor-staff-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default async function FloorStaffLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/admin");
  }
  return (
    <DedicatedWorkspaceBoundary responsibility="floor">
      <FloorStaffShell>{children}</FloorStaffShell>
    </DedicatedWorkspaceBoundary>
  );
}
