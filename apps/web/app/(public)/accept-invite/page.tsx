import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { localDemoMode, previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell";
import { LocalAccessLink } from "@/components/auth/local-access-link";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Set up your account");

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  if (localDemoMode) return <LocalAccessLink kind="invite" token={(await searchParams).token} />;
  if (!previewMode)
    return (
      <AuthShell>
        <AuthHeading title="Invitation link unavailable" />
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertDescription>
            Staff invitations aren’t enabled yet. Contact your restaurant owner for access. A
            preview link cannot grant access to a live restaurant.
          </NativeM3AlertDescription>
        </NativeM3Alert>
        <Button size="md" nativeButton={false} render={<Link href="/sign-in" />} className="mt-6">
          <Icon name="arrow_back" data-icon="inline-start" aria-hidden="true" />
          Back to sign in
        </Button>
      </AuthShell>
    );
  return (
    <AuthShell>
      <PasswordSetup kind="invite" />
    </AuthShell>
  );
}
