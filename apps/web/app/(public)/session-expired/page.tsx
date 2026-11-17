import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthSessionFeedback } from "@/components/auth/auth-feedback";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata = publicPageMetadata("Session expired");

export default function SessionExpiredPage() {
  return (
    <AuthShell>
      <AuthSessionFeedback screen="session-expired" />
    </AuthShell>
  );
}
