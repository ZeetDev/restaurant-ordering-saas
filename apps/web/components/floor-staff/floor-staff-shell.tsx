"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { FloorStaffHeader } from "@/components/floor-staff/floor-staff-header";
import {
  FloorStaffPreviewProvider,
  useFloorStaffPreview,
} from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorStaffSidebar } from "@/components/floor-staff/floor-staff-sidebar";
import { AppFooter } from "@/components/layout/app-footer";
import { StaffAppShell } from "@/components/layout/app-shell";
import { StaffSidebarTrigger } from "@/components/layout/staff-sidebar";
import { RestaurantRoleAlerts } from "@/components/restaurant-role-alerts";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { floorStaffHeaderPreview, floorStaffNavigation } from "@/data/static/floor-staff";

import { FloorActivityBadge } from "./floor-staff-activity";

export function FloorStaffShell({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  return (
    <FloorStaffPreviewProvider actorId={actorId}>
      <FloorStaffShellContent>{children}</FloorStaffShellContent>
    </FloorStaffPreviewProvider>
  );
}

function FloorStaffShellContent({ children }: { children: ReactNode }) {
  const { readyCount, requestCount, online } = useFloorStaffPreview();
  const pathname = usePathname();
  const currentPage = floorStaffNavigation.find((item) => {
    const href = `/floor-staff${item.segment ? `/${item.segment}` : ""}`;
    return pathname === href || (item.segment && pathname.startsWith(`${href}/`));
  });

  return (
    <>
      <StaffAppShell
        sidebar={<FloorStaffSidebar pathname={pathname} />}
        header={
          <FloorStaffHeader
            {...floorStaffHeaderPreview}
            readyCount={readyCount}
            requestCount={requestCount}
            title={
              pathname === "/floor-staff/design-states"
                ? "Design States"
                : pathname.startsWith("/floor-staff/tables/")
                  ? "Table Visit Detail"
                  : (currentPage?.label ?? floorStaffHeaderPreview.title)
            }
            description={currentPage?.description ?? floorStaffHeaderPreview.description}
            navigationTrigger={<StaffSidebarTrigger activity={<FloorActivityBadge compact />} />}
          />
        }
        footer={
          <AppFooter secondary="Restaurant operations workspace">
            © 2026 {floorStaffHeaderPreview.restaurantName}
          </AppFooter>
        }
      >
        <RestaurantRoleAlerts role="floor" active={online} />
        {children}
      </StaffAppShell>
    </>
  );
}
