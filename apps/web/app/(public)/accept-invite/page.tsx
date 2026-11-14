import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";

import { previewMode } from "@/lib/deployment-mode";
import { publicPageMetadata } from "@/lib/page-metadata";

import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordSetup } from "@/components/auth/password-setup";

export const metadata = publicPageMetadata("Set up your account");

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    preview?: string | string[];
    workspace?: string | string[];
  }>;
}) {
  const query = await searchParams;
  if (!previewMode)
    return (
      <AuthShell>
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"Invitation link unavailable"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Staff invitations aren’t enabled yet. Contact your restaurant owner for access. A
            preview link cannot grant access to a live restaurant.
          </NativeM3AlertDescription>
        </NativeM3Alert>
        <Button nativeButton={false} render={<Link href="/sign-in" />}>
          Back to sign in
        </Button>
      </AuthShell>
    );
  const token = typeof query.token === "string" ? query.token : "";
  const scenario = typeof query.preview === "string" ? query.preview : "";
  return (
    <AuthShell>
      <PasswordSetup
        key={`${token}:${scenario}:${query.workspace}`}
        kind="invite"
        token={token}
        scenario={scenario}
        workspace={typeof query.workspace === "string" ? query.workspace : ""}
      />
    </AuthShell>
  );
}
