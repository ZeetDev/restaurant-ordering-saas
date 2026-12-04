import { localDemoAllowed } from "@/lib/local-demo-session";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";
import { StaffSetupForm } from "@/components/auth/staff-setup-form";

export const metadata = publicPageMetadata("Set up staff access");

export default async function StaffSetupPage() {
  return (
    <AuthShell>
      {(await localDemoAllowed()) ? (
        <StaffSetupForm />
      ) : (
        <AuthHeading
          title="Staff setup unavailable"
          description="Contact your restaurant owner for access."
        />
      )}
    </AuthShell>
  );
}
