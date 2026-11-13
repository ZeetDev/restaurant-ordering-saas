import { FloorStaffShell } from "@/components/floor-staff/floor-staff-shell";
import { DedicatedWorkspaceBoundary } from "@/components/service/dedicated-workspace-boundary";

export default function FloorStaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <DedicatedWorkspaceBoundary responsibility="floor">
      <FloorStaffShell>{children}</FloorStaffShell>
    </DedicatedWorkspaceBoundary>
  );
}
