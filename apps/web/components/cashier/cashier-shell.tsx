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
import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";

import {
  CashierActivityBadge,
  CashierActivityProvider,
} from "@/components/cashier/cashier-activity";
import { CashierFooter } from "@/components/cashier/cashier-footer";
import { CashierHeader } from "@/components/cashier/cashier-header";
import {
  CashierPreviewProvider,
  useCashierPreview,
} from "@/components/cashier/cashier-preview-provider";
import { CashierSessionScreen } from "@/components/cashier/cashier-settings";
import { CashierSidebar } from "@/components/cashier/cashier-sidebar";
import { RestaurantRoleAlerts } from "@/components/restaurant-role-alerts";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { cashierNavigation, getCashierPage } from "@/data/static/cashier";

export function CashierShell({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  return (
    <CashierPreviewProvider actorId={actorId}>
      <CashierActivityProvider>
        <CashierShellContent>{children}</CashierShellContent>
      </CashierActivityProvider>
    </CashierPreviewProvider>
  );
}

function CashierShellContent({ children }: { children: ReactNode }) {
  const { session, preferences } = useCashierPreview();
  const { unseen } = useActivity();
  const pathname = usePathname();
  const page = getCashierPage(pathname) ?? cashierNavigation[0];
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const sidebarId = useId();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setNavigationOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <div hidden={session !== "active"} inert={session !== "active"}>
        <NavigationDrawer
          open={navigationOpen && session === "active"}
          onOpenChange={setNavigationOpen}
        >
          <a
            href="#cashier-content"
            className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
          >
            Skip to content
          </a>
          <StaffAppShell
            className="[--staff-sidebar-width:17.5rem]"
            sidebarExpanded={sidebarExpanded}
            sidebarId={sidebarId}
            sidebar={<CashierSidebar pathname={pathname} />}
            header={
              <CashierHeader
                title={page.label}
                description={page.description}
                navigationTrigger={
                  <>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="hidden lg:inline-flex"
                      aria-label={
                        sidebarExpanded
                          ? "Hide cashier sidebar"
                          : unseen.length
                            ? "Show cashier sidebar, new activity"
                            : "Show cashier sidebar"
                      }
                      aria-controls={sidebarId}
                      aria-expanded={sidebarExpanded}
                      onClick={() => setSidebarExpanded((value) => !value)}
                    >
                      <span className="relative">
                        {sidebarExpanded ? (
                          <IconLayoutSidebarLeftCollapse aria-hidden="true" className="size-5" />
                        ) : (
                          <IconLayoutSidebarRightCollapse aria-hidden="true" className="size-5" />
                        )}
                        {!sidebarExpanded && (
                          <span className="absolute -top-1 -right-1 flex">
                            <CashierActivityBadge compact />
                          </span>
                        )}
                      </span>
                    </Button>
                    <NavigationDrawerTrigger
                      label={
                        unseen.length
                          ? "Open cashier navigation, new activity"
                          : "Open cashier navigation"
                      }
                    >
                      <span className="relative">
                        <IconMenu2 aria-hidden="true" className="size-5" />
                        <span className="absolute -top-1 -right-1 flex">
                          <CashierActivityBadge compact />
                        </span>
                      </span>
                    </NavigationDrawerTrigger>
                  </>
                }
              />
            }
            footer={<CashierFooter />}
          >
            <div id="cashier-content" tabIndex={-1} className="outline-none">
              <RestaurantRoleAlerts
                role="cashier"
                active={session === "active"}
                soundEnabled={preferences.soundAlerts}
                bannersEnabled={preferences.desktopAlerts}
              />
              {children}
            </div>
          </StaffAppShell>
          <NavigationDrawerPanel
            title="Cashier navigation"
            closeLabel="Close cashier navigation"
            closeIcon={<IconX aria-hidden="true" className="size-5" />}
          >
            <CashierSidebar
              pathname={pathname}
              mobile
              onNavigate={() => setNavigationOpen(false)}
            />
          </NavigationDrawerPanel>
        </NavigationDrawer>
      </div>
      {session !== "active" && <CashierSessionScreen />}
    </>
  );
}
