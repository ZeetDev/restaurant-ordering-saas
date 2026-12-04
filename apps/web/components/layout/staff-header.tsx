"use client";

import { type ComponentProps, type ReactNode } from "react";

import { AppBar } from "@workspace/ui/components/m3e/app-bar";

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
