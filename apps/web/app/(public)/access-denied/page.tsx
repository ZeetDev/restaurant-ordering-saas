import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthSessionFeedback } from "@/components/auth/auth-feedback";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata = publicPageMetadata("Access denied");

export default function AccessDeniedPage() {
  return (
    <AuthShell>
      <AuthSessionFeedback screen="access-denied" />
    </AuthShell>
  );
}
