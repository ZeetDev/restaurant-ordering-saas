import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
// @icons schedule shield_lock
import { Icon } from "@workspace/ui/components/m3e/icon";

import { authEntryRoutes, type AuthLinkIssue, type PreviewAuthLink } from "@/lib/auth-preview";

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
    description: "Request a new link to continue.",
  },
  revoked: {
    title: "This link was revoked",
    description: "Ask your restaurant admin for a new link.",
  },
  used: {
    title: "This link was already used",
    description: "You can sign in, or request a new password reset link.",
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
      <div className="grid gap-3">
        <Button
          size="md"
          nativeButton={false}
          render={<Link href={canRecover ? routes.recovery : routes.signIn} />}
        >
          {!canRecover && <Icon name="arrow_back" data-icon="inline-start" aria-hidden="true" />}
          {canRecover ? "Request a new reset link" : "Back to sign in"}
        </Button>
        {issue === "used" && kind === "invite" && (
          <Button
            size="md"
            nativeButton={false}
            render={<Link href={routes.recovery} />}
            variant={"outline"}
          >
            Forgot your password?
          </Button>
        )}
      </div>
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
        title={expired ? "Sign in again" : "You don’t have access"}
        description={
          expired
            ? "Your session has expired."
            : "Ask your restaurant admin for access, or use another account."
        }
      />
      <Button size="md" nativeButton={false} render={<Link href="/sign-in" />}>
        {expired ? "Sign in again" : "Sign in with another account"}
      </Button>
    </>
  );
}
