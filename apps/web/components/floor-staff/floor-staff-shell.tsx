"use client";

import { type ReactNode, useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";

import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";
import { Menu, PanelLeftClose, PanelRightClose,   X } from "lucide-react";

import { FloorStaffHeader } from "@/components/floor-staff/floor-staff-header";
import {
  FloorStaffPreviewProvider,
  useFloorStaffPreview,
} from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorStaffSidebar } from "@/components/floor-staff/floor-staff-sidebar";

import { floorStaffHeaderPreview, floorStaffNavigation } from "@/data/static/floor-staff";

export function FloorStaffShell({ children }: { children: ReactNode }) {
  return (
    <FloorStaffPreviewProvider>
      <FloorStaffShellContent>{children}</FloorStaffShellContent>
    </FloorStaffPreviewProvider>
  );
}

function FloorStaffShellContent({ children }: { children: ReactNode }) {
  const { readyCount, requestCount } = useFloorStaffPreview();
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const sidebarId = useId();
  const currentPage = floorStaffNavigation.find(
    (item) => pathname === `/floor-staff${item.segment ? `/${item.segment}` : ""}`,
  );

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
            title={currentPage?.label ?? floorStaffHeaderPreview.title}
            description={currentPage?.description ?? floorStaffHeaderPreview.description}
            navigationTrigger={
              <>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="hidden lg:inline-flex"
                  aria-label={sidebarExpanded ? "Hide sidebar" : "Show sidebar"}
                  title={sidebarExpanded ? "Hide sidebar" : "Show sidebar"}
                  aria-expanded={sidebarExpanded}
                  aria-controls={sidebarId}
                  onClick={() => setSidebarExpanded((expanded) => !expanded)}
                >
                  {sidebarExpanded ? (
                    <PanelLeftClose  aria-hidden="true" className="size-5" />
                  ) : (
                      <PanelRightClose  aria-hidden="true" className="size-5" />
                  )}
                </Button>
                <NavigationDrawerTrigger>
                  <Menu aria-hidden="true" className="size-5" />
                </NavigationDrawerTrigger>
              </>
            }
          />
        }
      >
        {children}
      </StaffAppShell>
      <NavigationDrawerPanel closeIcon={<X aria-hidden="true" className="size-5" />}>
        <FloorStaffSidebar pathname={pathname} mobile onNavigate={() => setNavigationOpen(false)} />
      </NavigationDrawerPanel>
    </NavigationDrawer>
  );
}
