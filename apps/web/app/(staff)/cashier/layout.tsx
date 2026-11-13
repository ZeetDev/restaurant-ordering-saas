import { CashierShell } from "@/components/cashier/cashier-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default function CashierLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <DedicatedWorkspaceBoundary responsibility="cashier">
      <CashierShell>{children}</CashierShell>
    </DedicatedWorkspaceBoundary>
  );
}
