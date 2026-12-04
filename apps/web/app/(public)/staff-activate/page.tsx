import type { Metadata } from "next";

import { localDemoAllowed } from "@/lib/local-demo-session";

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";
import { StaffActivation } from "@/components/auth/staff-activation";

export const metadata: Metadata = {
  title: "Activate staff access · Table Service",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function StaffActivatePage() {
  return (
    <AuthShell>
      {(await localDemoAllowed()) ? (
        <StaffActivation />
      ) : (
        <AuthHeading
          title="Staff activation unavailable"
          description="Contact your restaurant owner for access."
        />
      )}
    </AuthShell>
  );
}
