"use client";

import { type ComponentProps, type ReactNode } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { AppBar } from "@workspace/ui/components/m3e/app-bar";
import { Button } from "@workspace/ui/components/m3e/button";

import { localDemoMode } from "@/lib/deployment-mode";

import { LocalSignOut } from "@/components/auth/local-sign-out";

export function StaffHeader({
  title,
  description,
  context,
  actions,
  navigationTrigger,
  ...props
}: Omit<
  ComponentProps<typeof AppBar>,
  "title" | "subtitle" | "leading" | "trailing" | "className" | "style"
> & {
  title: string;
  description?: string;
  context?: ReactNode;
  actions?: ReactNode;
  navigationTrigger?: ReactNode;
}) {
  return (
    <>
      <AppBar
        {...props}
        title={title}
        subtitle={description}
        leading={navigationTrigger}
        trailing={
          localDemoMode ? (
            <>
              {actions}
              <Button
                variant="text"
                nativeButton={false}
                render={<Link href="/account/password" />}
                onClick={() => hapticFeedback("selection")}
              >
                Your account
              </Button>
              <LocalSignOut />
            </>
          ) : (
            actions
          )
        }
      ></AppBar>
      {context}
    </>
  );
}
