"use client";

import { type ReactNode } from "react";

import { StaffClock } from "@workspace/ui/behavior/staff-clock";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { localDemoMode } from "@/lib/deployment-mode";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { StaffHeader } from "@/components/layout/staff-header";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { adminWorkspacePreview } from "@/data/static/admin";
import { adminStaffRoles } from "@/data/static/admin-staff";

export function AdminHeader({
  page,
  navigationTrigger,
}: {
  page: { description: string; title: string };
  navigationTrigger: ReactNode;
}) {
  const state = useRestaurantPreview();
  const profile = state.adminSetupDrafts.profile.value;
  const actorId = useDedicatedActor();
  const actor = localDemoMode ? state.staff.find((member) => member.id === actorId) : undefined;
  const role = adminStaffRoles.find((entry) => entry.value === actor?.role)?.label;
  return (
    <StaffHeader
      title={page.title}
      description={page.description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <Badge variant={"outline"}>
            <Icon name="location_on" aria-hidden="true" className="size-4" />
            {profile.outlet}
          </Badge>
          <Badge variant={"secondary"}>
            <Icon name="verified_user" aria-hidden="true" className="size-4" />
            {role ?? adminWorkspacePreview.role}
          </Badge>
          <div className="flex min-h-10 items-center gap-2 text-body-medium font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <Icon name="schedule" aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    ></StaffHeader>
  );
}
