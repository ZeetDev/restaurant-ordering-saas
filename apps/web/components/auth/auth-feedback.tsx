import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
// @icons schedule shield_lock
import { Icon } from "@workspace/ui/components/m3e/icon";

import { AuthHeading } from "./auth-shell";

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
