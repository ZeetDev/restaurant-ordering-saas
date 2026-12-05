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
        trailing={<div className="hidden lg:contents">{actions}</div>}
      ></AppBar>
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 lg:hidden">{actions}</div>
      {context}
    </>
  );
}
