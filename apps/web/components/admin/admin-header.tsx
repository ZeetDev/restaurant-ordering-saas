"use client";

import { IconClockHour3, IconMapPin, IconShieldCheck } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { StaffClock } from "@workspace/ui/components/staff-clock";
import { StaffHeader } from "@workspace/ui/components/staff-header";
import type { ReactNode } from "react";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { adminWorkspacePreview } from "@/data/static/admin";

export function AdminHeader({
  page,
  navigationTrigger,
}: {
  page: { description: string; title: string };
  navigationTrigger: ReactNode;
}) {
  const profile = useRestaurantPreview().adminSetupDrafts.profile.value;
  return (
    <StaffHeader
      title={page.title}
      description={page.description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <Badge variant="neutral" className="min-h-(--height-sm) gap-2 px-4 text-sm">
            <IconMapPin aria-hidden="true" className="size-4" />
            {profile.outlet}
          </Badge>
          <Badge variant="secondary" className="min-h-(--height-sm) gap-2 px-4 text-sm">
            <IconShieldCheck aria-hidden="true" className="size-4" />
            {adminWorkspacePreview.role}
          </Badge>
          <div className="flex min-h-(--height-sm) items-center gap-2 text-body font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <IconClockHour3 aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    />
  );
}
