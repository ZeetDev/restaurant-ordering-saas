import { redirect } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { CashierShell } from "@/components/cashier/cashier-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default async function CashierLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/admin");
  }
  return (
    <DedicatedWorkspaceBoundary responsibility="cashier">
      <CashierShell>{children}</CashierShell>
    </DedicatedWorkspaceBoundary>
  );
}
