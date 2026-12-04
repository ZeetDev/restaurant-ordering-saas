import { redirect } from "next/navigation";

import { localDemoMode, previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { KitchenShell } from "@/components/kitchen/kitchen-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";
import { LocalStaffBoundary } from "@/components/service/local-staff-boundary";

export default async function KitchenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/admin");
  }
  const Boundary = localDemoMode ? LocalStaffBoundary : DedicatedWorkspaceBoundary;
  return (
    <Boundary responsibility="kitchen">
      <KitchenShell>{children}</KitchenShell>
    </Boundary>
  );
}
