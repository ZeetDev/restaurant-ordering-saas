import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { OwnerSignupForm } from "@/components/owner/owner-signup-form";

export const metadata: Metadata = {
  title: { absolute: "Create your owner account · Table Service" },
};
export default function SignUpPage() {
  return (
    <AuthShell>
      <OwnerSignupForm />
    </AuthShell>
  );
}
