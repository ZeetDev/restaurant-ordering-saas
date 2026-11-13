import { KitchenShell } from "@/components/kitchen/kitchen-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default function KitchenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <DedicatedWorkspaceBoundary responsibility="kitchen">
      <KitchenShell>{children}</KitchenShell>
    </DedicatedWorkspaceBoundary>
  );
}
