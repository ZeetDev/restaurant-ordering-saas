"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import {
  FloorStaffPreviewProvider,
  useFloorStaffPreview,
} from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorStaffSidebar } from "@/components/floor-staff/floor-staff-sidebar";
import { AppFooter } from "@/components/layout/app-footer";
import { StaffAppShell } from "@/components/layout/app-shell";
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
        header={{
          title:
            pathname === "/floor-staff/design-states"
              ? "Design States"
              : pathname.startsWith("/floor-staff/tables/")
                ? "Table Visit Detail"
                : (currentPage?.label ?? floorStaffHeaderPreview.title),
          navigationActivity: <FloorActivityBadge compact />,
          shortcuts: [
            {
              href: "/floor-staff/ready-to-serve",
              icon: "done_all",
              count: readyCount,
              label: "ready to serve",
              activity: <FloorActivityBadge group="delivery:Ready" />,
              current: currentPage?.segment === "ready-to-serve",
            },
            {
              href: "/floor-staff/service-requests",
              icon: "notifications_active",
              count: requestCount,
              label: requestCount === 1 ? "open request" : "open requests",
              activity: <FloorActivityBadge group="requests:open" />,
              current: currentPage?.segment === "service-requests",
            },
          ],
        }}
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
