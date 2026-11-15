"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { AuthHeading, AuthShell } from "./auth-shell";

export function AuthRouteError({ retry }: { retry?: () => void }) {
  const router = useRouter();
  return (
    <AuthShell>
      <span className="mb-6 grid size-14 place-items-center rounded-full bg-error-container text-on-error-container">
        <Icon name="error" aria-hidden="true" className="size-7" />
      </span>
      <AuthHeading
        title="We couldn’t load this screen"
        description="Something unexpected happened. Try loading the screen again to continue."
      />
      <div className="grid gap-3">
        <Button onClick={retry ?? (() => router.push("/sign-in"))}>Try again</Button>
        <Button nativeButton={false} render={<Link href="/sign-in" />} variant={"outline"}>
          Back to sign in
        </Button>
      </div>
    </AuthShell>
  );
}
