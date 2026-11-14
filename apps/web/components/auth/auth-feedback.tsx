import Link from "next/link";

import { IconArrowRight, IconClock, IconKey, IconLock, IconShieldLock } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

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
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-restaurant-warning-soft text-restaurant-warning-ink">
        <IconKey aria-hidden="true" className="size-6" stroke={1.6} />
      </span>
      <AuthHeading {...message} />
      {!canRecover && issue !== "used" && (
        <Notice title="Ask your restaurant admin" className="mb-6">
          They can review your account in Staff & Access and generate a new setup link. Your
          assigned role is managed there.
        </Notice>
      )}
      <div className="grid gap-3">
        <Button
          size="xl"
          nativeButton={false}
          render={<Link href={canRecover ? routes.recovery : routes.signIn} />}
        >
          {canRecover ? "Request a new reset link" : "Back to sign in"}
          <IconArrowRight aria-hidden="true" />
        </Button>
        {issue === "used" && kind === "invite" && (
          <Button variant="outline" nativeButton={false} render={<Link href={routes.recovery} />}>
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
  const Icon = expired ? IconClock : IconShieldLock;
  return (
    <>
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-secondary-container text-primary">
        <Icon aria-hidden="true" className="size-7" stroke={1.6} />
      </span>
      <AuthHeading
        title={expired ? "Let’s get you signed back in" : "This workspace needs a different role"}
        description={
          expired
            ? "Your session has expired. Sign in again to continue working in your restaurant workspace."
            : "Your account doesn’t have access to this workspace. Ask your restaurant admin to review your assigned role, or sign in with the right account."
        }
      />
      <Notice
        className="mb-6"
        icon={<IconLock className="size-5" />}
        title={expired ? "Restaurant work stays in place" : "Access is assigned by your admin"}
      >
        {expired
          ? "Signing in again doesn’t cancel restaurant orders, close visits or change payments."
          : "Kitchen, Floor staff, Cashier, Manager and Owner accounts each have their own responsibilities."}
      </Notice>
      <Button size="xl" className="w-full" nativeButton={false} render={<Link href="/sign-in" />}>
        {expired ? "Sign in again" : "Sign in with another account"}
        <IconArrowRight aria-hidden="true" />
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
