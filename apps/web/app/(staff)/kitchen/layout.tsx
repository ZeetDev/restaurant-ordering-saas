import { redirect } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { KitchenShell } from "@/components/kitchen/kitchen-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default async function KitchenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/admin");
  }
  return (
    <DedicatedWorkspaceBoundary responsibility="kitchen">
      <KitchenShell>{children}</KitchenShell>
    </DedicatedWorkspaceBoundary>
  );
}
