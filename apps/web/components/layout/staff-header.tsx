"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { StaffClock } from "@workspace/ui/behavior/staff-clock";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";
import type { ReactNode } from "react";

import { DedicatedWorkspaceLink } from "@/components/service/dedicated-workspace-link";

import { StaffSidebarTrigger } from "./staff-sidebar";

export type StaffHeaderProps = {
  title: string;
  navigationActivity?: ReactNode;
  context?: readonly { icon: string; label: string; tone?: "error" }[];
  shortcuts?: readonly {
    href: string;
    icon: string;
    count: number;
    label: string;
    activity: ReactNode;
    current?: boolean;
  }[];
  action?: ReactNode;
};

export function StaffHeader({
  title,
  navigationActivity,
  context,
  shortcuts,
  action,
}: StaffHeaderProps) {
  return (
    <header
      data-slot="staff-header"
      className="flex w-full flex-wrap items-center gap-x-4 border-b border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <div className="mx-4 flex min-h-20 min-w-0 flex-[1_1_22rem] items-center gap-3 sm:gap-4">
        <StaffSidebarTrigger activity={navigationActivity} />
        <Typography as="h1" variant="H2" className="min-w-0 wrap-anywhere">
          {title}
        </Typography>
      </div>

      <div className="mx-4 my-2 flex min-w-0 flex-[0_1_auto] flex-wrap items-center gap-x-3 gap-y-2">
        {context?.map(({ icon, label, tone }) => (
          <Typography
            key={icon}
            as="span"
            variant="B2"
            tone={tone ?? "muted"}
            className="inline-flex min-w-0 items-center gap-2 wrap-anywhere"
          >
            <Icon name={icon} size={18} className="shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Typography>
        ))}
        {shortcuts?.map(({ href, icon, count, label, activity, current }) => (
          <Button
            key={href}
            nativeButton={false}
            role="link"
            render={<DedicatedWorkspaceLink href={href} />}
            variant={current ? "tonal" : "outlined"}
            size="md"
            aria-current={current ? "page" : undefined}
            onClick={() => hapticFeedback("selection")}
          >
            <Icon name={icon} aria-hidden="true" />
            <span aria-hidden="true" className="inline-flex items-center gap-1.5">
              <SlidingNumber value={count} /> {label}
            </span>
            <span className="sr-only">
              {count} {label}
            </span>
            {activity}
          </Button>
        ))}
        {action}
        <Typography
          as="span"
          variant="B2"
          tone="muted"
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap"
        >
          <Icon name="schedule" size={18} aria-hidden="true" />
          <StaffClock />
        </Typography>
      </div>
    </header>
  );
}
