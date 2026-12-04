import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";

import { requireLocalDemoIdentity } from "@/lib/local-demo-session";

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";
import { LocalSignOut } from "@/components/auth/local-sign-out";

import { adminStaffRoles, type ServiceResponsibility } from "@/data/static/admin-staff";

import { DedicatedWorkspaceBoundary } from "./dedicated-workspace-boundary";

export async function LocalStaffBoundary({
  children,
  responsibility,
}: {
  children: React.ReactNode;
  responsibility: ServiceResponsibility | "manage";
}) {
  const panelRole = responsibility === "manage" ? "manager" : responsibility;
  const panel = adminStaffRoles.find((entry) => entry.value === panelRole)!;
  const identity = await requireLocalDemoIdentity(panel.href);
  if (identity.panels.includes(panelRole))
    return (
      <DedicatedWorkspaceBoundary responsibility={responsibility} localActor={identity.staffId}>
        {children}
      </DedicatedWorkspaceBoundary>
    );
  const destination = adminStaffRoles.find((entry) => entry.value === identity.role)!.href;
  return (
    <AuthShell>
      <AuthHeading
        title="This panel is unavailable"
        description="Open the panel assigned to your account."
      />
      <div className="flex flex-wrap gap-2">
        <Button nativeButton={false} render={<Link href={destination} />}>
          Open my panel
        </Button>
        <LocalSignOut />
      </div>
    </AuthShell>
  );
}
