import { redirect } from "next/navigation";

import {
  localDemoAllowed,
  localDemoToken,
  requireLocalDemoIdentity,
} from "@/lib/local-demo-session";
import { localWorkspace } from "@/lib/local-demo-store";

import { AuthShell } from "@/components/auth/auth-shell";
import { LocalAccountPassword } from "@/components/auth/local-account-password";

import { adminStaffRoles } from "@/data/static/admin-staff";

export default async function AccountPasswordPage() {
  if (!(await localDemoAllowed())) redirect("/sign-in");
  const identity = await requireLocalDemoIdentity("/account/password");
  const workspace = localWorkspace(await localDemoToken())!;
  const member = workspace.state.staff.find((entry) => entry.id === identity.staffId)!;
  const destination = adminStaffRoles.find((entry) => entry.value === member.role)!.href;
  return (
    <AuthShell>
      <LocalAccountPassword
        name={member.name}
        username={member.username ?? member.contact}
        destination={destination}
        staffManaged={member.role !== "owner"}
      />
    </AuthShell>
  );
}
