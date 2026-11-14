"use client";

import { type ComponentProps, type ReactNode } from "react";

import { AppBar } from "@workspace/ui/components/m3e/app-bar";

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
        trailing={actions}
      ></AppBar>
      {context}
    </>
  );
}
