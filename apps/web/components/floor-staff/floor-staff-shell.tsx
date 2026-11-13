"use client";

import { type ReactNode, useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";

import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarRightCollapse,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { useActivity } from "@workspace/ui/components/activity";
import { AppFooter } from "@workspace/ui/components/app-footer";
import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";

import { FloorStaffHeader } from "@/components/floor-staff/floor-staff-header";
import {
  FloorStaffPreviewProvider,
  useFloorStaffPreview,
} from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorStaffSidebar } from "@/components/floor-staff/floor-staff-sidebar";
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
  const { unseen } = useActivity();
  const { readyCount, requestCount, online } = useFloorStaffPreview();
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const sidebarId = useId();
  const currentPage = floorStaffNavigation.find((item) => {
    const href = `/floor-staff${item.segment ? `/${item.segment}` : ""}`;
    return pathname === href || (item.segment && pathname.startsWith(`${href}/`));
  });

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setNavigationOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <NavigationDrawer open={navigationOpen} onOpenChange={setNavigationOpen}>
      <StaffAppShell
        className="[--staff-sidebar-width:17.5rem]"
        sidebarExpanded={sidebarExpanded}
        sidebarId={sidebarId}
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
            navigationTrigger={
              <>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="hidden lg:inline-flex"
                  aria-label={
                    sidebarExpanded
                      ? "Hide sidebar"
                      : unseen.length
                        ? "Show sidebar, new activity"
                        : "Show sidebar"
                  }
                  title={sidebarExpanded ? "Hide sidebar" : "Show sidebar"}
                  aria-expanded={sidebarExpanded}
                  aria-controls={sidebarId}
                  onClick={() => setSidebarExpanded((expanded) => !expanded)}
                >
                  <span className="relative">
                    {sidebarExpanded ? (
                      <IconLayoutSidebarLeftCollapse aria-hidden="true" className="size-5" />
                    ) : (
                      <IconLayoutSidebarRightCollapse aria-hidden="true" className="size-5" />
                    )}
                    {!sidebarExpanded && (
                      <span className="absolute -top-1 -right-1 flex">
                        <FloorActivityBadge compact />
                      </span>
                    )}
                  </span>
                </Button>
                <NavigationDrawerTrigger
                  label={
                    unseen.length ? "Open floor navigation, new activity" : "Open floor navigation"
                  }
                >
                  <span className="relative">
                    <IconMenu2 aria-hidden="true" className="size-5" />
                    <span className="absolute -top-1 -right-1 flex">
                      <FloorActivityBadge compact />
                    </span>
                  </span>
                </NavigationDrawerTrigger>
              </>
            }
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
      <NavigationDrawerPanel closeIcon={<IconX aria-hidden="true" className="size-5" />}>
        <FloorStaffSidebar pathname={pathname} mobile onNavigate={() => setNavigationOpen(false)} />
      </NavigationDrawerPanel>
    </NavigationDrawer>
  );
}
