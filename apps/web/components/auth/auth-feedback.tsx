import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons schedule shield_lock
import { Icon } from "@workspace/ui/components/m3e/icon";

import { authEntryRoutes, type AuthLinkIssue, type PreviewAuthLink } from "@/lib/auth-preview";
import { previewMode } from "@/lib/deployment-mode";

import { AuthHeading } from "./auth-shell";

const linkMessages: Record<AuthLinkIssue, { title: string; description: string }> = {
  missing: {
    title: "Your link is missing",
    description: "Open the complete link you received. If you don’t have it, ask for a new one.",
  },
  invalid: {
    title: "This link isn’t available",
    description:
      "The link may be incomplete or replaced by a newer one. Use the latest link you received.",
  },
  expired: {
    title: "This link has expired",
    description:
      "For your account’s security, setup and reset links are available for a limited time. You’ll need a new link to continue.",
  },
  revoked: {
    title: "This link was revoked",
    description:
      "Your restaurant admin canceled this link or changed your account details. Ask them to review your access and generate a fresh link.",
  },
  used: {
    title: "This link was already used",
    description:
      "You’ve already completed this step. Sign in to your workspace, or request a new link if you need to reset your password.",
  },
  inactive: {
    title: "Your account is inactive",
    description:
      "Your restaurant admin needs to restore your account before you can finish setup or sign in.",
  },
  changed: {
    title: "Your account details changed",
    description:
      "This link was created for an earlier version of your account. Ask your restaurant admin for a fresh link.",
  },
};

export function AuthLinkFeedback({
  issue,
  kind,
  demo = false,
}: {
  issue: AuthLinkIssue;
  kind: PreviewAuthLink["kind"];
  demo?: boolean;
}) {
  const routes = authEntryRoutes(demo);
  const message = linkMessages[issue];
  const canRecover = kind === "reset" && issue !== "inactive";
  return (
    <>
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-tertiary-container text-on-tertiary-container">
        <Icon name="key" aria-hidden="true" className="size-6" />
      </span>
      <AuthHeading {...message} />
      {!canRecover && issue !== "used" && (
        <NativeM3Alert variant={"default"} role={"status"}>
          <NativeM3AlertTitle>{"Ask your restaurant admin"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            They can review your account in Staff & Access and generate a new setup link. Your
            assigned role is managed there.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid gap-3">
        <Button
          nativeButton={false}
          render={<Link href={canRecover ? routes.recovery : routes.signIn} />}
        >
          {canRecover ? "Request a new reset link" : "Back to sign in"}
          <Icon name="arrow_forward" aria-hidden="true" />
        </Button>
        {issue === "used" && kind === "invite" && (
          <Button nativeButton={false} render={<Link href={routes.recovery} />} variant={"outline"}>
            Forgot your password?
          </Button>
        )}
      </div>
      <p className="mt-6 text-xs/5 text-muted-foreground">
        Design preview · Demo links work only in the browser where they were generated. No live
        account is changed.
      </p>
    </>
  );
}

export function AuthSessionFeedback({ screen }: { screen: "session-expired" | "access-denied" }) {
  const expired = screen === "session-expired";
  const iconName = expired ? "schedule" : "shield_lock";
  return (
    <>
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-primary">
        <Icon name={iconName} aria-hidden="true" className="size-7" />
      </span>
      <AuthHeading
        title={expired ? "Let’s get you signed back in" : "This workspace needs a different role"}
        description={
          expired
            ? "Your session has expired. Sign in again to continue working in your restaurant workspace."
            : "Your account doesn’t have access to this workspace. Ask your restaurant admin to review your assigned role, or sign in with the right account."
        }
      />
      <NativeM3Alert variant={"default"} role={"status"}>
        {<Icon name="lock" className="size-5" />}
        <NativeM3AlertTitle>
          {expired ? "Restaurant work stays in place" : "Access is assigned by your admin"}
        </NativeM3AlertTitle>
        <NativeM3AlertDescription>
          {expired
            ? "Signing in again doesn’t cancel restaurant orders, close visits or change payments."
            : "Kitchen, Floor staff, Cashier, Manager and Owner accounts each have their own responsibilities."}
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <Button nativeButton={false} render={<Link href="/sign-in" />}>
        {expired ? "Sign in again" : "Sign in with another account"}
        <Icon name="arrow_forward" aria-hidden="true" />
      </Button>
      {previewMode && (
        <p className="mt-6 text-xs/5 text-muted-foreground">
          Design preview · This screen illustrates the feedback state. No real session or permission
          is changed.
        </p>
      )}
    </>
  );
}
